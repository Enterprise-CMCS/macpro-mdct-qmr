import { gunzipSync } from "node:zlib";
import handler from "../../libs/handler-lib";
import { StatusCodes } from "../../utils/constants/constants";
import { parseCoreSetParameters } from "../../utils/parseParameters";
import sanitizeHtml from "sanitize-html";

export const getPDF = handler(
  parseCoreSetParameters,
  async (request) => {
    // The body will be base64-encoded HTML, like "PGh0bWw..."
    const rawBody = request.body as unknown as string;
    if (!rawBody) {
      throw new Error("Missing request body");
    }
    if (rawBody.startsWith("{")) {
      throw new Error("Body must be base64-encoded HTML, not a JSON object");
    }
    const { docraptorApiKey, STAGE } = process.env;
    if (!docraptorApiKey) {
      throw new Error("No config found to make request to PDF API");
    }

    const compressedBuffer = Buffer.from(rawBody, "base64");

    let decodedHtml;
    try {
      decodedHtml = gunzipSync(compressedBuffer).toString();
    } catch (error) {
      throw new Error("Failed to decompress gzipped HTML: " + error);
    }

    // DOMPurify was making us timeout on large documents, so switched to sanitize-html
    // Use sanitize-html to match previous DOMPurify config, and allow Chakra necessary tags/attributes
    const sanitizedHtml = sanitizeHtml(decodedHtml, buildSanitizationConfig());

    const requestBody = {
      user_credentials: docraptorApiKey,
      doc: {
        document_content: sanitizedHtml,
        type: "pdf" as const,
        // This tag differentiates QMR and CARTS requests in DocRaptor's logs.
        tag: "QMR",
        test: STAGE !== "production",
        prince_options: {
          profile: "PDF/UA-1" as const,
        },
      },
    };

    const arrayBuffer = await sendDocRaptorRequest(requestBody);
    const base64PdfData = Buffer.from(arrayBuffer).toString("base64");
    return {
      status: StatusCodes.SUCCESS,
      body: base64PdfData,
    };
  },
  // This endpoint expects a non-JSON string, so handler-lib will not parse it.
  true
);

async function sendDocRaptorRequest(request: DocRaptorRequestBody) {
  const response = await fetch("https://docraptor.com/docs", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(request),
  });

  await handlePdfStatusCode(response);

  const pdfPageCount = response.headers.get("X-DocRaptor-Num-Pages");
  console.debug(`Successfully generated a ${pdfPageCount}-page PDF.`);

  return response.arrayBuffer();
}

/*
 * These settings are a best-effort to prevent attacks on DocRaptor's servers.
 * Since no one but the user making the request will see the resulting PDF,
 * these settings are more relaxed than how we sanitize other API requests.
 * Notably, we allow `style` (tags and attrs), which is normally forbidden.
 * Some sanitization parameters explained:
 *  - "head" - Add <head> to the tag allowlist. It's important.
 *  - "html" - We want the entire <html> document returned.
 *  - "link" - We use <link> tags to include some styles.
 *  - "base" - The <base> tag tells the renderer to treat relative
 *    URLs (such as <img src="/bar.jpg"/>) as absolute ones (such as
 *    <img src="https://foo.com/bar.jpg"/>). Without this, DocRaptor would
 *    reject our documents; when they render it on their servers, relative
 *    URLs would appear as filesystem access attempts, which they disallow.
 *  - "polyline" - This makes checkbox checkmarks visible
 *  - "style" - Chakra UI uses style tags for critical CSS.
 */
const buildSanitizationConfig = (): sanitizeHtml.IOptions => {
  const defaults = sanitizeHtml.defaults;
  const extraAttributes = {
    a: [...defaults.allowedAttributes.a, "rel"],
    img: [...defaults.allowedAttributes.img, "class", "style"],
    link: ["rel", "href", "type", "media"],
    base: ["href", "target"],
    input: [
      "type",
      "value",
      "checked",
      "disabled",
      "placeholder",
      "name",
      "id",
      "class",
      "style",
    ],
    button: ["type", "name", "id", "class", "style"],
    svg: [
      "width",
      "height",
      "viewBox",
      "xmlns",
      "fill",
      "stroke",
      "class",
      "style",
    ],
    path: ["d", "fill", "stroke", "class", "style"],
    polyline: ["points"],
  };
  const extraTags = ["html", "body", "head", "style", "label", "form"];
  return {
    // We must allowVulnerableTags in order to preserve `<style>` tags
    allowVulnerableTags: true,
    allowedAttributes: {
      ...defaults.allowedAttributes,
      ...extraAttributes,
      "*": ["class", "style", "id", "data-*"],
    },
    allowedTags: [
      ...defaults.allowedTags,
      ...Object.keys(extraAttributes),
      ...extraTags,
    ],
    // Explicitly includes sanitize-html's own default nonTextTags (which this option otherwise replaces) plus "iframe".
    // `...defaults.nonTextTags` is not currently supported by this version of sanitize-html.
    nonTextTags: ["script", "style", "textarea", "option", "xmp", "iframe"],
  };
};

/**
 * If PDF generation was not successful, log the reason and throw an error.
 *
 * For more details see https://docraptor.com/documentation/api/status_codes
 */
async function handlePdfStatusCode(response: Response) {
  if (response.status === 200) {
    return;
  }

  const xmlErrorMessage = await response.text();
  console.warn("DocRaptor Error Message:\n" + xmlErrorMessage);

  switch (response.status) {
    case 400: // Bad Request
    case 422: // Unprocessable Entity
      throw new Error("PDF generation failed - possibly an HTML issue");
    case 401: // Unauthorized
    case 403: // Forbidden
      throw new Error(
        "PDF generation failed - possibly a configuration or throttle issue"
      );
    default:
      throw new Error(
        `Received status code ${response.status} from PDF generation service`
      );
  }
}

type DocRaptorRequestBody = {
  /** Your DocRaptor API key */
  user_credentials: string;
  doc: DocRaptorParameters;
};

/**
 * Here is some in-band documentation for the more common DocRaptor options.
 * There also options for JS handling, asset handling, PDF metadata, and more.
 * Note that we do not use DocRaptor's hosting; we return the PDF directly.
 * For more details see https://docraptor.com/documentation/api
 */
type DocRaptorParameters = {
  /** Test documents are watermarked, but don't count against API limits. */
  test?: boolean;
  /** We only use `pdf`. */
  type: "pdf" | "xls" | "xlsx";
  /** The HTML to render. Either this or `document_url` is required. */
  document_content?: string;
  /** The URL to fetch and render. Either this or `document_content` is required. */
  document_url?: string;
  /** Synchronous calls have a 60s limit. Callbacks are required for longer-running docs. */
  async?: boolean;
  /** This name will show up in the logs: https://docraptor.com/doc_logs */
  name?: string;
  /** This tag will also show up in DocRaptor's logs. */
  tag?: string;
  /** Should DocRaptor run JS embedded in your HTML? Default is `false`. */
  javascript?: boolean;
  prince_options: {
    /**
     * In theory we can choose a different PDF version, but UA-1 is the only accessible one.
     * https://docraptor.com/documentation/article/6637003-accessible-tagged-pdfs
     */
    profile: "PDF/UA-1";
    /** The default is `print`. */
    media?: "print" | "screen";
    /** May be needed to load relative urls. Alternatively, use the `<base>` tag. */
    baseurl?: string;
    /** The title of your PDF. By default this is the `<title>` of your HTML. */
    pdf_title?: string;
    /** This may be used to override the default DPI of `96`. */
    css_dpi?: number;
  };
};

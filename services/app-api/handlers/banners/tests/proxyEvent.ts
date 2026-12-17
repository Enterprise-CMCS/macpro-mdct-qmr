import { APIGatewayProxyEvent } from "../../../types";

export const testBanner = {
  title: "test banner",
  description: "test description",
  link: "https://www.mocklink.com",
  startDate: 1000,
  endDate: 2000,
};

export const proxyEvent: APIGatewayProxyEvent = {
  body: "{}",
  headers: { "x-api-key": "test" },
  pathParameters: { bannerId: "admin-banner-id" },
  queryStringParameters: { bannerId: "testKey" },
};

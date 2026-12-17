import { CoreSetAbbr } from "@qmr/shared";
import {
  stateCombinedLoadedList,
  stateLoadedSeparateList,
} from "./coreSetStatesList";

export interface CoreSetFields {
  [key: string]: CoreSetField[];
}

export interface CoreSetField {
  type: string;
  label: string;
  loaded?: string[];
  abbr: CoreSetAbbr[];
  path?: string;
  exist?: boolean;
  stateList?: string[];
}

export const coreSets: CoreSetFields = {
  "2021": [
    {
      type: "coreSet",
      label: "Adult",
      loaded: [],
      abbr: [CoreSetAbbr.ACS],
    },
    {
      type: "coreSet",
      label: "Child",
      path: "add-child",
      abbr: [CoreSetAbbr.CCS],
    },
    {
      type: "coreSet",
      label: "Health Home",
      path: "add-hh",
      abbr: [CoreSetAbbr.HHCS],
    },
  ],
  "2022": [
    {
      type: "coreSet",
      label: "Adult",
      loaded: [],
      abbr: [CoreSetAbbr.ACS],
    },
    {
      type: "coreSet",
      label: "Child",
      path: "add-child",
      abbr: [CoreSetAbbr.CCS],
    },
    {
      type: "coreSet",
      label: "Health Home",
      path: "add-hh",
      abbr: [CoreSetAbbr.HHCS],
    },
  ],
  "2023": [
    {
      type: "coreSet",
      label: "Adult",
      loaded: [],
      abbr: [CoreSetAbbr.ACS],
    },
    {
      type: "coreSet",
      label: "Child",
      path: "add-child",
      abbr: [CoreSetAbbr.CCS],
    },
    {
      type: "coreSet",
      label: "Health Home",
      path: "add-hh",
      abbr: [CoreSetAbbr.HHCS],
    },
  ],
  "2024": [
    {
      type: "coreSet",
      label: "Adult",
      path: "add-adult",
      loaded: stateCombinedLoadedList["2024"],
      abbr: [CoreSetAbbr.ACS],
    },
    {
      type: "coreSet",
      label: "Adult",
      path: "add-adult",
      loaded: stateLoadedSeparateList("2024"),
      abbr: [CoreSetAbbr.ACSC, CoreSetAbbr.ACSM],
    },
    {
      type: "coreSet",
      label: "Child",
      path: "add-child",
      loaded: stateCombinedLoadedList["2024"],
      abbr: [CoreSetAbbr.CCS],
    },
    {
      type: "coreSet",
      label: "Child",
      path: "add-child",
      loaded: stateLoadedSeparateList("2024"),
      abbr: [CoreSetAbbr.CCSC, CoreSetAbbr.CCSM],
    },
    {
      type: "coreSet",
      label: "Health Home",
      path: "add-hh",
      abbr: [CoreSetAbbr.HHCS],
    },
  ],
  "2025": [
    {
      type: "coreSet",
      label: "Adult",
      path: "add-adult",
      loaded: stateCombinedLoadedList["2025"],
      abbr: [CoreSetAbbr.ACS],
    },
    {
      type: "coreSet",
      label: "Adult",
      path: "add-adult",
      loaded: stateLoadedSeparateList("2025"),
      abbr: [CoreSetAbbr.ACSC, CoreSetAbbr.ACSM],
    },
    {
      type: "coreSet",
      label: "Child",
      path: "add-child",
      loaded: stateCombinedLoadedList["2025"],
      abbr: [CoreSetAbbr.CCS],
    },
    {
      type: "coreSet",
      label: "Child",
      path: "add-child",
      loaded: stateLoadedSeparateList("2025"),
      abbr: [CoreSetAbbr.CCSC, CoreSetAbbr.CCSM],
    },
    {
      type: "coreSet",
      label: "Health Home",
      path: "add-hh",
      abbr: [CoreSetAbbr.HHCS],
    },
  ],
  "2026": [
    {
      type: "coreSet",
      label: "Adult",
      path: "add-adult",
      loaded: stateCombinedLoadedList["2026"],
      abbr: [CoreSetAbbr.ACS],
    },
    {
      type: "coreSet",
      label: "Adult",
      path: "add-adult",
      loaded: stateLoadedSeparateList("2026"),
      abbr: [CoreSetAbbr.ACSC, CoreSetAbbr.ACSM],
    },
    {
      type: "coreSet",
      label: "Child",
      path: "add-child",
      loaded: stateCombinedLoadedList["2026"],
      abbr: [CoreSetAbbr.CCS],
    },
    {
      type: "coreSet",
      label: "Child",
      path: "add-child",
      loaded: stateLoadedSeparateList("2026"),
      abbr: [CoreSetAbbr.CCSC, CoreSetAbbr.CCSM],
    },
    {
      type: "coreSet",
      label: "Health Home",
      path: "add-hh",
      abbr: [CoreSetAbbr.HHCS],
    },
  ],
  "2027": [
    {
      type: "coreSet",
      label: "Adult",
      path: "add-adult",
      loaded: stateCombinedLoadedList["2027"],
      abbr: [CoreSetAbbr.ACS],
    },
    {
      type: "coreSet",
      label: "Adult",
      path: "add-adult",
      loaded: stateLoadedSeparateList("2027"),
      abbr: [CoreSetAbbr.ACSC, CoreSetAbbr.ACSM],
    },
    {
      type: "coreSet",
      label: "Child",
      path: "add-child",
      loaded: stateCombinedLoadedList["2027"],
      abbr: [CoreSetAbbr.CCS],
    },
    {
      type: "coreSet",
      label: "Child",
      path: "add-child",
      loaded: stateLoadedSeparateList("2027"),
      abbr: [CoreSetAbbr.CCSC, CoreSetAbbr.CCSM],
    },
    {
      type: "coreSet",
      label: "Health Home",
      path: "add-hh",
      abbr: [CoreSetAbbr.HHCS],
    },
  ],
};

import { PerformanceMeasureData } from "shared/commonQuestions/PerformanceMeasure/data";
import * as Types from "shared/types";

export namespace DataDrivenTypes {
  export type OptionalMeasureStrat = Types.OmsNode[];
  export type SingleOmsNode = Types.OmsNode;
  export type PerformanceMeasure = PerformanceMeasureData;
  export type DataSource = Types.DataSourceData;
}

import { describe, expect, it } from "vitest";
import { saps3Engine } from "@/features/clinical-calculators/engines/engine";

describe("saps3Engine", () => {
  it("mantém escore baixo em cenário estável", () => {
    const parsed = saps3Engine.parse({
      age: 30,
      preIcuLengthOfStayDays: 2,
      priorLocation: "operating_room",
      oncologicTherapy: false,
      metastaticCancer: false,
      hematologicMalignancy: false,
      nyhaIv: false,
      cirrhosis: false,
      aids: false,
      vasoactiveBeforeAdmission: false,
      admissionType: "planned",
      admissionReason: "cardiovascular_other",
      surgicalStatus: "elective_surgery",
      surgerySite: "none",
      acuteInfection: "none",
      gcsLowest: 15,
      bilirubinHighest: 1,
      temperatureHighest: 36.5,
      creatinineHighest: 1,
      heartRateHighest: 100,
      whiteBloodCellsLowest: 10,
      phLowest: 7.4,
      plateletsLowest: 200,
      systolicBloodPressureLowest: 130,
      mechanicalVentilation: false,
      pao2: 90,
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    const result = saps3Engine.compute(parsed.data);
    expect(Number(result.headline.value)).toBeLessThan(41);
    expect(result.headline.status).toBe("Risco baixo");
  });

  it("gera faixa intermediária neurológica", () => {
    const parsed = saps3Engine.parse({
      age: 68,
      preIcuLengthOfStayDays: 5,
      priorLocation: "emergency",
      oncologicTherapy: false,
      metastaticCancer: false,
      hematologicMalignancy: false,
      nyhaIv: false,
      cirrhosis: false,
      aids: false,
      vasoactiveBeforeAdmission: false,
      admissionType: "unplanned",
      admissionReason: "focal_neurologic_deficit",
      surgicalStatus: "no_surgery",
      surgerySite: "none",
      acuteInfection: "none",
      gcsLowest: 14,
      bilirubinHighest: 1.5,
      temperatureHighest: 36.5,
      creatinineHighest: 1.1,
      heartRateHighest: 118,
      whiteBloodCellsLowest: 11,
      phLowest: 7.36,
      plateletsLowest: 180,
      systolicBloodPressureLowest: 115,
      mechanicalVentilation: false,
      pao2: 72,
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    const result = saps3Engine.compute(parsed.data);
    expect(Number(result.headline.value)).toBeGreaterThanOrEqual(40);
    expect(Number(result.headline.value)).toBeLessThan(50);
  });

  it("reconhece gravidade alta", () => {
    const parsed = saps3Engine.parse({
      age: 82,
      preIcuLengthOfStayDays: 32,
      priorLocation: "other",
      oncologicTherapy: true,
      metastaticCancer: true,
      hematologicMalignancy: false,
      nyhaIv: false,
      cirrhosis: true,
      aids: false,
      vasoactiveBeforeAdmission: true,
      admissionType: "unplanned",
      admissionReason: "septic_shock",
      surgicalStatus: "no_surgery",
      surgerySite: "none",
      acuteInfection: "respiratory",
      gcsLowest: 5,
      bilirubinHighest: 6.2,
      temperatureHighest: 34.2,
      creatinineHighest: 4.3,
      heartRateHighest: 168,
      whiteBloodCellsLowest: 20,
      phLowest: 7.19,
      plateletsLowest: 32,
      systolicBloodPressureLowest: 65,
      mechanicalVentilation: true,
      pao2: 78,
      fio2: 1,
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    const result = saps3Engine.compute(parsed.data);
    expect(Number(result.headline.value)).toBeGreaterThanOrEqual(60);
    expect(result.headline.status).toBe("Risco alto");
  });
});

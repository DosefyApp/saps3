import { z } from "zod";
import { buildEngine } from "@/features/clinical-calculators/engines/helpers";

const schema = z.object({
  age: z.coerce.number().int().min(16).max(120),
  preIcuLengthOfStayDays: z.coerce.number().int().min(0).max(365),
  priorLocation: z.enum(["operating_room", "emergency", "other_icu", "other"]),
  oncologicTherapy: z.coerce.boolean(),
  metastaticCancer: z.coerce.boolean(),
  hematologicMalignancy: z.coerce.boolean(),
  nyhaIv: z.coerce.boolean(),
  cirrhosis: z.coerce.boolean(),
  aids: z.coerce.boolean(),
  vasoactiveBeforeAdmission: z.coerce.boolean(),
  admissionType: z.enum(["planned", "unplanned"]),
  admissionReason: z.enum([
    "cardiovascular_other",
    "rhythm_disturbance",
    "hypovolemic_hemorrhagic_shock",
    "hypovolemic_nonhemorrhagic_shock",
    "septic_shock",
    "anaphylactic_mixed_undefined_shock",
    "hepatic_failure",
    "digestive_other",
    "severe_pancreatitis",
    "acute_abdomen_or_other_digestive",
    "neurologic_other",
    "intracranial_mass_effect",
    "focal_neurologic_deficit",
    "seizures",
    "coma_confusion_delirium_agitation",
  ]),
  surgicalStatus: z.enum(["elective_surgery", "emergency_surgery", "no_surgery"]),
  surgerySite: z.enum(["none", "transplant", "trauma", "cabg_without_valve", "stroke_neurosurgery", "other"]),
  acuteInfection: z.enum(["none", "nosocomial", "respiratory"]),
  gcsLowest: z.coerce.number().int().min(3).max(15),
  bilirubinHighest: z.coerce.number().min(0).max(60),
  temperatureHighest: z.coerce.number().min(25).max(45),
  creatinineHighest: z.coerce.number().min(0.1).max(20),
  heartRateHighest: z.coerce.number().min(20).max(260),
  whiteBloodCellsLowest: z.coerce.number().min(0.1).max(80),
  phLowest: z.coerce.number().min(6.8).max(7.9),
  plateletsLowest: z.coerce.number().min(1).max(1000),
  systolicBloodPressureLowest: z.coerce.number().min(20).max(260),
  mechanicalVentilation: z.coerce.boolean(),
  pao2: z.coerce.number().min(20).max(600),
  fio2: z.coerce.number().min(0.21).max(1).optional(),
});

function scoreAge(value: number) {
  if (value >= 80) return 18;
  if (value >= 75) return 15;
  if (value >= 70) return 13;
  if (value >= 60) return 9;
  if (value >= 40) return 5;
  return 0;
}

function scorePreIcuStay(days: number) {
  if (days >= 28) return 7;
  if (days >= 14) return 6;
  return 0;
}

const priorLocationScores = {
  operating_room: 0,
  emergency: 5,
  other_icu: 7,
  other: 8,
} as const;

const admissionReasonScores = {
  cardiovascular_other: 0,
  rhythm_disturbance: -5,
  hypovolemic_hemorrhagic_shock: 3,
  hypovolemic_nonhemorrhagic_shock: 3,
  septic_shock: 5,
  anaphylactic_mixed_undefined_shock: 5,
  hepatic_failure: 6,
  digestive_other: 0,
  severe_pancreatitis: 9,
  acute_abdomen_or_other_digestive: 3,
  neurologic_other: 0,
  intracranial_mass_effect: 10,
  focal_neurologic_deficit: 7,
  seizures: -4,
  coma_confusion_delirium_agitation: 4,
} as const;

const surgicalStatusScores = {
  elective_surgery: 0,
  emergency_surgery: 6,
  no_surgery: 5,
} as const;

const surgerySiteScores = {
  none: 0,
  transplant: -11,
  trauma: -8,
  cabg_without_valve: -6,
  stroke_neurosurgery: 5,
  other: 0,
} as const;

const acuteInfectionScores = {
  none: 0,
  nosocomial: 4,
  respiratory: 5,
} as const;

function scoreComorbidities(values: z.infer<typeof schema>) {
  return (
    (values.oncologicTherapy ? 3 : 0) +
    (values.metastaticCancer ? 11 : 0) +
    (values.hematologicMalignancy ? 6 : 0) +
    (values.nyhaIv ? 6 : 0) +
    (values.cirrhosis ? 8 : 0) +
    (values.aids ? 8 : 0)
  );
}

function scoreGcs(value: number) {
  if (value <= 4) return 15;
  if (value === 5) return 10;
  if (value === 6) return 7;
  if (value <= 12) return 2;
  return 0;
}

function scoreBilirubin(value: number) {
  if (value >= 6) return 5;
  if (value >= 2) return 4;
  return 0;
}

function scoreTemperature(value: number) {
  return value < 35 ? 7 : 0;
}

function scoreCreatinine(value: number) {
  if (value >= 3.5) return 8;
  if (value >= 2) return 7;
  if (value >= 1.2) return 2;
  return 0;
}

function scoreHeartRate(value: number) {
  if (value >= 160) return 7;
  if (value >= 120) return 5;
  return 0;
}

function scoreWhiteBloodCells(value: number) {
  return value >= 15 ? 2 : 0;
}

function scorePh(value: number) {
  return value <= 7.25 ? 3 : 0;
}

function scorePlatelets(value: number) {
  if (value < 20) return 13;
  if (value < 50) return 8;
  if (value < 100) return 5;
  return 0;
}

function scoreSystolicBloodPressure(value: number) {
  if (value < 40) return 11;
  if (value < 70) return 8;
  if (value < 120) return 3;
  return 0;
}

function scoreOxygenation(values: z.infer<typeof schema>) {
  if (values.mechanicalVentilation) {
    const fio2 = values.fio2 ?? 0.21;
    const ratio = values.pao2 / fio2;
    return {
      score: ratio < 100 ? 11 : 7,
      label: `PaO2/FiO2 ${ratio.toFixed(0)} em ventilação mecânica`,
    };
  }

  return {
    score: values.pao2 < 60 ? 5 : 0,
    label: `PaO2 ${values.pao2.toFixed(0)} sem ventilação mecânica`,
  };
}

export const saps3Engine = buildEngine(schema, (values) => {
  const boxI = [
    ["Idade", scoreAge(values.age)],
    ["Tempo pré-UTI", scorePreIcuStay(values.preIcuLengthOfStayDays)],
    ["Local prévio", priorLocationScores[values.priorLocation]],
    ["Comorbidades", scoreComorbidities(values)],
    ["Vasoativo antes da admissão", values.vasoactiveBeforeAdmission ? 3 : 0],
  ] as const;

  const boxII = [
    ["Admissão", values.admissionType === "unplanned" ? 3 : 0],
    ["Razão principal", admissionReasonScores[values.admissionReason]],
    ["Status cirúrgico", surgicalStatusScores[values.surgicalStatus]],
    ["Sítio cirúrgico", surgerySiteScores[values.surgerySite]],
    ["Infecção aguda", acuteInfectionScores[values.acuteInfection]],
  ] as const;

  const oxygenation = scoreOxygenation(values);

  const boxIII = [
    ["GCS", scoreGcs(values.gcsLowest)],
    ["Bilirrubina", scoreBilirubin(values.bilirubinHighest)],
    ["Temperatura", scoreTemperature(values.temperatureHighest)],
    ["Creatinina", scoreCreatinine(values.creatinineHighest)],
    ["Frequência cardíaca", scoreHeartRate(values.heartRateHighest)],
    ["Leucócitos", scoreWhiteBloodCells(values.whiteBloodCellsLowest)],
    ["pH", scorePh(values.phLowest)],
    ["Plaquetas", scorePlatelets(values.plateletsLowest)],
    ["PAS", scoreSystolicBloodPressure(values.systolicBloodPressureLowest)],
    ["Oxigenação", oxygenation.score],
  ] as const;

  const boxIScore = boxI.reduce((sum, [, score]) => sum + score, 0);
  const boxIIScore = boxII.reduce((sum, [, score]) => sum + score, 0);
  const boxIIIScore = boxIII.reduce((sum, [, score]) => sum + score, 0);
  const total = 16 + boxIScore + boxIIScore + boxIIIScore;

  let status = "Risco baixo";
  let tone: "success" | "info" | "warning" | "danger" = "success";

  if (total >= 41 && total <= 49) {
    status = "Risco baixo a moderado";
    tone = "info";
  } else if (total >= 50 && total <= 59) {
    status = "Risco moderado a alto";
    tone = "warning";
  } else if (total >= 60) {
    status = "Risco alto";
    tone = "danger";
  }

  return {
    headline: {
      label: "SAPS 3",
      value: String(total),
      status,
      tone,
      description: "SAPS 3 = 16 pontos fixos + Box I + Box II + Box III.",
    },
    interpretation: {
      title: "Interpretação clínica",
      tone,
      description:
        "O SAPS 3 estima gravidade na admissão da UTI. Pode ser complementado por equações de mortalidade globais ou regionais, mas não substitui avaliação clínica contínua.",
      bullets: [
        oxygenation.label,
      ],
    },
    calculation: {
      title: "Como foi calculado",
      tone: "default",
      bullets: [
        `Offset fixo = 16`,
        `Box I = ${boxIScore}`,
        `Box II = ${boxIIScore}`,
        `Box III = ${boxIIIScore}`,
        `SAPS 3 total = 16 + ${boxIScore} + ${boxIIScore} + ${boxIIIScore} = ${total}`,
      ],
    },
    extraPanels: [
      {
        title: "Subtotais por box",
        tone,
        rows: [
          { label: "Offset", value: "16" },
          { label: "Box I", value: String(boxIScore) },
          { label: "Box II", value: String(boxIIScore) },
          { label: "Box III", value: String(boxIIIScore) },
        ],
      },
      {
        title: "Principais contribuintes",
        tone,
        bullets: [...boxI, ...boxII, ...boxIII]
          .filter(([, score]) => score !== 0)
          .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
          .slice(0, 6)
          .map(([label, score]) => `${label}: ${score > 0 ? "+" : ""}${score}`),
      },
    ],
  };
});

export const calculatorEngine = saps3Engine;

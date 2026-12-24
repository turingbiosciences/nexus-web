import { Project, DashboardStats } from '@/types/project';
import { getRelativeTime } from '@/lib/utils/date-utils';

// Helper function to create dates relative to now
function daysAgo(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

function hoursAgo(hours: number): Date {
  const date = new Date();
  date.setHours(date.getHours() - hours);
  return date;
}

// Mock project data for development
export const mockProjects: Project[] = [
  {
    id: '1',
    name: 'sJIA Metabolites Analysis',
    description:
      'Comprehensive metabolite profiling for systemic juvenile idiopathic arthritis patients. Analyzing biomarkers and disease progression indicators.',
    createdAt: daysAgo(12),
    updatedAt: hoursAgo(2),
    datasets: [
      {
        id: 'd1-1',
        filename: 'patient_cohort_metadata.csv',
        size: 48_532, // ~47.4 KB
        uploadedAt: daysAgo(10),
      },
      {
        id: 'd1-2',
        filename: 'metabolite_peak_table.xlsx',
        size: 1_824_392, // ~1.74 MB
        uploadedAt: daysAgo(6),
      },
      {
        id: 'd1-3',
        filename: 'qc_report.pdf',
        size: 362_114, // ~353 KB
        uploadedAt: hoursAgo(5),
      },
    ],
    datasetCount: 3,
    lastActivity: '2 hours ago',
  },
  {
    id: '2',
    name: 'COVID-19 Proteomics',
    description:
      'Multi-omics study of protein expression patterns in COVID-19 patients across disease severity stages.',
    createdAt: daysAgo(56),
    updatedAt: daysAgo(7),
    completedAt: daysAgo(7),
    results: [
      {
        id: 'r2-1',
        name: 'Differential Expression Analysis',
        type: 'Statistical Report',
        createdAt: daysAgo(10),
        size: 2_345_112,
      },
      {
        id: 'r2-2',
        name: 'Pathway Enrichment Results',
        type: 'JSON Data',
        createdAt: daysAgo(9),
        size: 184_221,
      },
      {
        id: 'r2-3',
        name: 'Final Analysis Report',
        type: 'PDF Document',
        createdAt: daysAgo(7),
        size: 1_223_992,
      },
    ],
    datasets: [
      {
        id: 'd2-1',
        filename: 'protein_expression_matrix.csv',
        size: 5_234_882,
        uploadedAt: daysAgo(40),
      },
      {
        id: 'd2-2',
        filename: 'sample_manifest.csv',
        size: 92_114,
        uploadedAt: daysAgo(39),
      },
      {
        id: 'd2-3',
        filename: 'mass_spec_runs_batch1.raw',
        size: 734_003_221,
        uploadedAt: daysAgo(35),
      },
      {
        id: 'd2-4',
        filename: 'mass_spec_runs_batch2.raw',
        size: 806_553_114,
        uploadedAt: daysAgo(33),
      },
      {
        id: 'd2-5',
        filename: 'differential_expression_results.tsv',
        size: 2_345_112,
        uploadedAt: daysAgo(20),
      },
      {
        id: 'd2-6',
        filename: 'pathway_enrichment_output.json',
        size: 184_221,
        uploadedAt: daysAgo(14),
      },
      {
        id: 'd2-7',
        filename: 'figures_archive.zip',
        size: 12_553_882,
        uploadedAt: daysAgo(9),
      },
      {
        id: 'd2-8',
        filename: 'final_report.pdf',
        size: 1_223_992,
        uploadedAt: daysAgo(7),
      },
    ],
    datasetCount: 8,
    lastActivity: '7 days ago',
  },
  {
    id: '3',
    name: "Alzheimer's Biomarker Discovery",
    description:
      "Identification of novel biomarkers for early detection of Alzheimer's disease using machine learning approaches.",
    createdAt: daysAgo(3),
    updatedAt: daysAgo(2),
    datasets: [],
    datasetCount: 0,
    lastActivity: '2 days ago',
  },
  {
    id: '4',
    name: 'Cancer Cell Line Screening',
    description:
      'High-throughput screening of drug responses across multiple cancer cell lines to identify therapeutic targets.',
    createdAt: daysAgo(17),
    updatedAt: hoursAgo(5),
    datasets: [
      {
        id: 'd4-1',
        filename: 'cell_line_metadata.csv',
        size: 151_223,
        uploadedAt: daysAgo(15),
      },
      {
        id: 'd4-2',
        filename: 'drug_panel_plate_layout.pdf',
        size: 553_221,
        uploadedAt: daysAgo(15),
      },
      {
        id: 'd4-3',
        filename: 'viability_readout_batch1.csv',
        size: 2_553_882,
        uploadedAt: daysAgo(14),
      },
      {
        id: 'd4-4',
        filename: 'viability_readout_batch2.csv',
        size: 2_612_112,
        uploadedAt: daysAgo(13),
      },
      {
        id: 'd4-5',
        filename: 'compound_annotations.tsv',
        size: 446_221,
        uploadedAt: daysAgo(12),
      },
      {
        id: 'd4-6',
        filename: 'quality_control_metrics.json',
        size: 183_992,
        uploadedAt: daysAgo(11),
      },
      {
        id: 'd4-7',
        filename: 'dose_response_curves_batch1.png',
        size: 823_441,
        uploadedAt: daysAgo(9),
      },
      {
        id: 'd4-8',
        filename: 'dose_response_curves_batch2.png',
        size: 806_112,
        uploadedAt: daysAgo(8),
      },
      {
        id: 'd4-9',
        filename: 'screen_summary_interim.pdf',
        size: 1_223_992,
        uploadedAt: daysAgo(6),
      },
      {
        id: 'd4-10',
        filename: 'ml_feature_matrix.parquet',
        size: 23_553_882,
        uploadedAt: daysAgo(4),
      },
      {
        id: 'd4-11',
        filename: 'prediction_results.json',
        size: 2_345_112,
        uploadedAt: daysAgo(3),
      },
      {
        id: 'd4-12',
        filename: 'heatmap_visualization.svg',
        size: 106_553,
        uploadedAt: hoursAgo(6),
      },
    ],
    datasetCount: 12,
    lastActivity: '5 hours ago',
  },
  {
    id: '5',
    name: 'Diabetes Risk Prediction',
    description:
      'Predictive modeling of type 2 diabetes risk using clinical and genomic data from longitudinal cohort studies.',
    createdAt: daysAgo(73),
    updatedAt: daysAgo(27),
    completedAt: daysAgo(27),
    results: [
      {
        id: 'r5-1',
        name: 'Risk Model Performance Metrics',
        type: 'CSV Data',
        createdAt: daysAgo(30),
        size: 145_223,
      },
      {
        id: 'r5-2',
        name: 'Feature Importance Analysis',
        type: 'JSON Data',
        createdAt: daysAgo(28),
        size: 98_441,
      },
      {
        id: 'r5-3',
        name: 'Model Validation Report',
        type: 'PDF Document',
        createdAt: daysAgo(27),
        size: 1_223_992,
      },
    ],
    datasets: [
      {
        id: 'd5-1',
        filename: 'cohort_labs_baseline.csv',
        size: 823_441,
        uploadedAt: daysAgo(60),
      },
      {
        id: 'd5-2',
        filename: 'cohort_labs_followup.csv',
        size: 806_112,
        uploadedAt: daysAgo(55),
      },
      {
        id: 'd5-3',
        filename: 'genomic_variants_panel.vcf',
        size: 12_553_882,
        uploadedAt: daysAgo(50),
      },
      {
        id: 'd5-4',
        filename: 'model_training_features.parquet',
        size: 23_553_882,
        uploadedAt: daysAgo(40),
      },
      {
        id: 'd5-5',
        filename: 'risk_model_report.pdf',
        size: 1_223_992,
        uploadedAt: daysAgo(27),
      },
    ],
    datasetCount: 5,
    lastActivity: '27 days ago',
  },
  {
    id: '6',
    name: 'Rare Disease Genomics',
    description:
      'Whole genome sequencing analysis for rare genetic disorders to identify causative mutations and inheritance patterns.',
    createdAt: daysAgo(1),
    updatedAt: hoursAgo(3),
    datasets: [],
    datasetCount: 0,
    lastActivity: '3 hours ago',
  },
];

/**
 * A longer made-up history, so lists show what a well-used account looks like:
 * the same datasets repeated with different models. Nothing is filed under a
 * project yet, except the last set.
 */
const HISTORY_SETS: { name: string; variants: string[]; parent?: string }[] = [
  {
    name: 'Coral Reef Survey North Bay',
    variants: ['raw', 'filtered', 'normalized', 'log scaled'],
  },
  {
    name: 'Seagrass Growth Panel',
    variants: ['2023 plots', '2024 plots', 'combined'],
  },
  { name: 'Loggerhead Nest Temps', variants: ['hourly', 'daily', 'weekly'] },
  { name: 'Mangrove Soil Chemistry', variants: ['shallow', 'deep'] },
  { name: 'Tidepool Imaging', variants: ['batch 1', 'batch 2'] },
  {
    name: 'Plankton Count Baseline',
    variants: ['spring', 'summer', 'autumn'],
    parent: 'Plankton Count Baseline',
  },
];
const HISTORY_MODELS = ['RF', 'XGBoost', 'CatBoost', 'LightGBM', 'LinearBoost'];
const HISTORY_SINGLES = [
  'Hawksbill Shell Scans',
  'Water Clarity Pilot',
  'Sponge Count Trial',
  'Current Meter Check',
  'Kelp Drift Notes',
  'Salinity Sensor Demo',
  'Conch Size Sample',
  'Upload Smoke Test',
  'Lagoon Acoustics',
  'Sandbar Mapping',
  'Pelican Sightings',
  'Buoy Telemetry',
  'Shoreline Photos',
];

export const mockTaskHistory: Project[] = [
  ...HISTORY_SETS.flatMap(({ name, variants, parent }) =>
    variants.flatMap((variant) =>
      HISTORY_MODELS.map((model) => ({
        name: `${name} - ${variant} ${model}`,
        parent,
      }))
    )
  ),
  ...HISTORY_SINGLES.map((name) => ({ name, parent: undefined })),
].map(({ name, parent }, i) => {
  // Spread across the past months, with neighbours a few hours apart.
  const at = hoursAgo(20 + i * 31);
  return {
    id: `history-${i + 1}`,
    name,
    description: 'Made-up sample task.',
    createdAt: at,
    updatedAt: at,
    lastActivityAt: at,
    lastActivity: getRelativeTime(at),
    datasetCount: 1,
    datasets: [],
    metadata: parent ? { parent_project: parent } : {},
  };
});

export const mockDashboardStats: DashboardStats = {
  total_projects: 3,
  total_ml_runs: 5,
  algorithm_wins: {
    random_forest: 2,
    xgboost: 1,
    catboost: 1,
    lightgbm: 1,
    linear_boost: 0,
  },
  total_runtime_seconds: 6300.5,
  recent_runs: [
    {
      job_id: 'mock-run-1',
      project_id: '1',
      project_name: 'sJIA Metabolites Analysis',
      algorithm: 'Random Forest',
      status: 'completed',
      runtime_seconds: 2700,
      created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      ended_at: new Date(
        Date.now() - 2 * 60 * 60 * 1000 + 2700 * 1000
      ).toISOString(),
    },
    {
      job_id: 'mock-run-2',
      project_id: '4',
      project_name: 'Cancer Cell Line Screening',
      algorithm: 'XGBoost',
      status: 'running',
      runtime_seconds: 1380,
      created_at: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    },
    {
      job_id: 'mock-run-3',
      project_id: '5',
      project_name: 'Diabetes Risk Prediction',
      algorithm: 'LightGBM',
      status: 'completed',
      runtime_seconds: 4020,
      created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      ended_at: new Date(
        Date.now() - 24 * 60 * 60 * 1000 + 4020 * 1000
      ).toISOString(),
    },
  ],
};

export function getProjectById(id: string): Project | undefined {
  return [...mockProjects, ...mockTaskHistory].find((p) => p.id === id);
}

const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const { connectDB, disconnectDB } = require('../config/db');
const Project = require('../models/Project');
const Plot = require('../models/Plot');

const DEFAULT_INVENTORY_DATE = new Date('2026-12-04T00:00:00.000Z');

const PROJECT_NAMES = ['Vintage Estate', 'Spring North', 'Kohistan Enclave'];

/**
 * Raw inventory dataset derived from Section 11 (source of truth).
 * Unknown project, block, sector, sizeMarla, areaType, and demandPrice
 * remain null rather than being guessed.
 * Non-individual "Series" entries (Plot 415 Series, Plot 338 Series) and
 * the unnumbered I Precinct 1 size reference note are intentionally omitted.
 */
const INVENTORY_PLOTS = [
  // 1. Additional plot inventory (project/block not explicitly specified)
  {
    projectName: null,
    block: null,
    sector: null,
    plotNumber: 'G-290',
    sizeMarla: 10,
    areaType: null,
    categories: ['60 ft Road'],
    roadWidth: 60,
    demandPrice: 22000000,
    status: 'Available',
  },
  {
    projectName: null,
    block: null,
    sector: null,
    plotNumber: 'G-791',
    sizeMarla: null,
    areaType: null,
    categories: [],
    demandPrice: 8500000,
    status: 'Available',
  },
  {
    projectName: null,
    block: null,
    sector: null,
    plotNumber: 'G-882',
    sizeMarla: null,
    areaType: null,
    categories: [],
    demandPrice: 8500000,
    status: 'Available',
  },
  {
    projectName: null,
    block: null,
    sector: null,
    plotNumber: 'IP1-235',
    sizeMarla: null,
    areaType: null,
    categories: ['Corner'],
    demandPrice: 6800000,
    status: 'Available',
  },
  {
    projectName: null,
    block: null,
    sector: null,
    plotNumber: 'IP2-16',
    sizeMarla: null,
    areaType: null,
    categories: [],
    demandPrice: 8200000,
    status: 'Available',
  },
  {
    projectName: null,
    block: null,
    sector: null,
    plotNumber: 'IP2-154',
    sizeMarla: null,
    areaType: null,
    categories: [],
    demandPrice: 8500000,
    status: 'Available',
  },
  {
    projectName: null,
    block: null,
    sector: null,
    plotNumber: 'G-422',
    sizeMarla: null,
    areaType: null,
    categories: ['Map Approved'],
    demandPrice: 17000000,
    status: 'Available',
  },
  {
    projectName: null,
    block: null,
    sector: null,
    plotNumber: 'F-51',
    sizeMarla: 5,
    areaType: null,
    categories: [],
    demandPrice: 10000000,
    status: 'Available',
  },
  {
    projectName: null,
    block: null,
    sector: null,
    plotNumber: 'G-1242',
    sizeMarla: null,
    areaType: null,
    categories: [],
    demandPrice: 8500000,
    status: 'Available',
  },
  {
    projectName: null,
    block: null,
    sector: null,
    plotNumber: 'G-1243',
    sizeMarla: null,
    areaType: null,
    categories: [],
    demandPrice: 8500000,
    status: 'Available',
  },
  {
    projectName: null,
    block: null,
    sector: null,
    plotNumber: 'G-1215',
    sizeMarla: null,
    areaType: null,
    categories: [],
    demandPrice: 8200000,
    status: 'Available',
  },

  // 2. Kohistan Enclave
  {
    projectName: 'Kohistan Enclave',
    block: 'E Block',
    sector: null,
    plotNumber: '99',
    sizeMarla: 12,
    areaType: null,
    categories: ['Corner', 'Map Approved'],
    demandPrice: 24000000,
    status: 'Available',
    description: 'Soil Test: Normal',
  },

  // 3. Sold plots
  {
    projectName: null,
    block: 'I Block',
    sector: null,
    plotNumber: '57',
    sizeMarla: null,
    areaType: null,
    categories: ['Corner'],
    demandPrice: null,
    status: 'Sold',
    soldPrice: 9100000,
  },
  {
    projectName: null,
    block: 'G Block',
    sector: null,
    plotNumber: '917',
    sizeMarla: null,
    areaType: null,
    categories: [],
    demandPrice: null,
    status: 'Sold',
    soldPrice: 8200000,
    sellerNotes:
      'Reported total deal: Rs. 82 Lac. Payment details — Sarmad: Rs. 25,000 (payment purpose not specified); Bayana: Rs. 2 Lac; Remaining amount: Rs. 80 Lac; Payment method: Bank channel and transfer; Expected payment date: 7 December 2026. Note: Payment components total Rs. 82.25 Lac whereas reported total deal is Rs. 82 Lac — verify discrepancy before finalizing.',
  },

  // 4. Additional plots — Block/Project details need confirmation
  {
    projectName: null,
    block: null,
    sector: null,
    plotNumber: '25',
    sizeMarla: null,
    areaType: null,
    categories: [],
    demandPrice: 9500000,
    status: 'Available',
  },
  {
    projectName: null,
    block: null,
    sector: null,
    plotNumber: '344',
    sizeMarla: null,
    areaType: null,
    categories: [],
    demandPrice: 8500000,
    status: 'Available',
  },
  {
    projectName: null,
    block: null,
    sector: null,
    plotNumber: '416',
    sizeMarla: null,
    areaType: null,
    categories: ['Corner'],
    demandPrice: 8500000,
    status: 'Available',
  },
  {
    projectName: null,
    block: null,
    sector: null,
    plotNumber: '84',
    sizeMarla: null,
    areaType: null,
    categories: [],
    demandPrice: 10000000,
    status: 'Available',
  },
  {
    projectName: null,
    block: null,
    sector: null,
    plotNumber: '418',
    sizeMarla: null,
    areaType: null,
    categories: [],
    demandPrice: null,
    status: 'Available',
    description: 'Listed under I Precinct 4 (block/project details need confirmation)',
  },
  {
    projectName: null,
    block: null,
    sector: null,
    plotNumber: '338A',
    sizeMarla: null,
    areaType: null,
    categories: [],
    demandPrice: 7700000,
    status: 'Available',
    description: 'Listed under I Precinct 4 (block/project details need confirmation)',
  },

  // 5. Original Vintage Estate inventory (Inventory Date: 4 December 2026)
  {
    projectName: 'Vintage Estate',
    block: 'E Block',
    sector: null,
    plotNumber: '319',
    sizeMarla: 5,
    areaType: 'Possession Area',
    categories: ['Rare Item'],
    demandPrice: 13000000,
    status: 'Available',
  },
  {
    projectName: 'Vintage Estate',
    block: 'G Block',
    sector: null,
    plotNumber: '563',
    sizeMarla: 7.2,
    areaType: 'Possession Area',
    categories: ['40 ft Road'],
    roadWidth: 40,
    demandPrice: 11500000,
    status: 'Available',
  },
  {
    projectName: 'Vintage Estate',
    block: 'G Block',
    sector: null,
    plotNumber: '857',
    sizeMarla: 5,
    areaType: 'Possession Area',
    categories: [],
    demandPrice: 9800000,
    status: 'Available',
  },
  {
    projectName: 'Vintage Estate',
    block: 'G Block',
    sector: null,
    plotNumber: '1001',
    sizeMarla: 5,
    areaType: 'Possession Area',
    categories: [],
    demandPrice: 9600000,
    status: 'Available',
  },
  {
    projectName: 'Vintage Estate',
    block: 'I Block',
    sector: 'P1',
    plotNumber: '83',
    sizeMarla: 5,
    areaType: 'Possession Area',
    categories: ['Corner', '50 ft Road'],
    roadWidth: 50,
    demandPrice: 10000000,
    status: 'Available',
  },
  {
    projectName: 'Vintage Estate',
    block: 'I Block',
    sector: 'P1',
    plotNumber: '332',
    sizeMarla: 5,
    areaType: 'Possession Area',
    categories: ['Front Back Open', '50 ft Road'],
    roadWidth: 50,
    demandPrice: 9200000,
    status: 'Available',
  },
  {
    projectName: 'Vintage Estate',
    block: 'I Block',
    sector: 'P4',
    plotNumber: '23',
    sizeMarla: 5,
    areaType: 'Possession Area',
    categories: [],
    demandPrice: 7700000,
    status: 'Available',
  },
  {
    projectName: 'Vintage Estate',
    block: 'I Block',
    sector: 'P4',
    plotNumber: '359',
    sizeMarla: 5,
    areaType: 'Possession Area',
    categories: [],
    demandPrice: 7500000,
    status: 'Available',
  },
  {
    projectName: 'Vintage Estate',
    block: 'I Block',
    sector: 'P4',
    plotNumber: '90',
    sizeMarla: 5,
    areaType: 'Non Cutting Area',
    categories: ['Corner'],
    demandPrice: 6500000,
    status: 'Available',
  },

  // 6. Original Spring North inventory (Inventory Date: 4 December 2026)
  {
    projectName: 'Spring North',
    block: null,
    sector: 'P3',
    plotNumber: '48',
    sizeMarla: 9.8,
    areaType: 'Cutting Area',
    categories: ['Front Back Open'],
    demandPrice: 14500000,
    status: 'Available',
  },
  {
    projectName: 'Spring North',
    block: null,
    sector: 'P3',
    plotNumber: '193',
    sizeMarla: 7.2,
    areaType: 'Cutting Area',
    categories: [],
    demandPrice: 11000000,
    status: 'Available',
  },
  {
    projectName: 'Spring North',
    block: null,
    sector: 'P4',
    plotNumber: '423',
    sizeMarla: 5,
    areaType: 'Cutting Area',
    categories: ['Corner', '40 ft Road'],
    roadWidth: 40,
    demandPrice: 7000000,
    status: 'Available',
  },
  {
    projectName: 'Spring North',
    block: null,
    sector: 'P4',
    plotNumber: '465',
    sizeMarla: 5,
    areaType: 'Cutting Area',
    categories: ['Semi Corner'],
    demandPrice: 7000000,
    status: 'Available',
  },
  {
    projectName: 'Spring North',
    block: null,
    sector: 'P1',
    plotNumber: '234',
    sizeMarla: 5,
    areaType: 'Possession Area',
    categories: ['Corner', 'Pair', 'Map Approved'],
    demandPrice: 9500000,
    status: 'Available',
  },
  {
    projectName: 'Spring North',
    block: null,
    sector: 'P1',
    plotNumber: '235',
    sizeMarla: 5,
    areaType: 'Possession Area',
    categories: ['Pair Plots'],
    demandPrice: 8200000,
    status: 'Available',
  },
];

/**
 * Ensures required projects exist without overwriting existing records.
 *
 * @returns {Promise<Map<string, import('mongoose').Types.ObjectId>>}
 */
async function ensureProjects() {
  const projectMap = new Map();

  for (const name of PROJECT_NAMES) {
    const now = new Date();
    await Project.updateOne(
      { name },
      {
        $setOnInsert: {
          name,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        },
      },
      { upsert: true, timestamps: false }
    );

    const projectDoc = await Project.findOne({ name }).select('_id name').lean();
    if (!projectDoc) {
      throw new Error(`Failed to resolve project record for "${name}"`);
    }
    projectMap.set(name, projectDoc._id);
  }

  return projectMap;
}

/**
 * Runs the idempotent plot inventory seed process.
 */
async function seedPlots() {
  let inserted = 0;
  let skipped = 0;
  let failed = 0;

  try {
    await connectDB();
    console.log('Connected to MongoDB.');

    await Project.init();
    await Plot.init();

    const projectMap = await ensureProjects();
    console.log(`Projects ready: ${Array.from(projectMap.keys()).join(', ')}`);

    for (const rawPlot of INVENTORY_PLOTS) {
      const { projectName, ...rest } = rawPlot;
      let resolvedProjectId = null;

      if (projectName) {
        resolvedProjectId = projectMap.get(projectName);
        if (!resolvedProjectId) {
          failed += 1;
          console.error(
            `Failed plot "${rawPlot.plotNumber}": Unknown project "${projectName}"`
          );
          continue;
        }
      }

      const candidate = new Plot({
        ...rest,
        projectId: resolvedProjectId,
        inventoryDate: rawPlot.inventoryDate || DEFAULT_INVENTORY_DATE,
      });

      try {
        await candidate.validate();
      } catch (validationError) {
        failed += 1;
        console.error(
          `Validation failed for plot "${rawPlot.plotNumber}" (${projectName || 'Unspecified project'}): ${validationError.message}`
        );
        continue;
      }

      const docToInsert = candidate.toObject({ versionKey: false });
      delete docToInsert._id;
      const now = new Date();
      docToInsert.createdAt = now;
      docToInsert.updatedAt = now;

      const identityFilter = {
        projectId: docToInsert.projectId,
        block: docToInsert.block,
        sector: docToInsert.sector,
        plotNumber: docToInsert.plotNumber,
      };

      try {
        const result = await Plot.updateOne(
          identityFilter,
          { $setOnInsert: docToInsert },
          { upsert: true, timestamps: false }
        );

        if (result.upsertedCount === 1) {
          inserted += 1;
        } else {
          skipped += 1;
        }
      } catch (dbError) {
        failed += 1;
        console.error(
          `Database error for plot "${rawPlot.plotNumber}" (${projectName || 'Unspecified project'}): ${dbError.message}`
        );
      }
    }

    console.log(
      `Seed summary — Total processed: ${INVENTORY_PLOTS.length}, Inserted: ${inserted}, Skipped: ${skipped}, Failed: ${failed}`
    );

    if (failed > 0) {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error(`Seed script failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
    console.log('MongoDB connection closed.');
  }
}

if (require.main === module) {
  seedPlots();
}

module.exports = {
  seedPlots,
  INVENTORY_PLOTS,
};

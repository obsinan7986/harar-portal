import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  CategoryType,
  PrismaClient,
  Status,
} from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set in .env");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const ATTRACTION_CATEGORIES = [
  "Gate",
  "Mosque",
  "Shrine",
  "Museum",
  "Historic House",
  "Market",
  "Viewpoint",
  "Other",
] as const;

const FACILITY_CATEGORIES = [
  "Hotel",
  "Restaurant",
  "Cafe",
  "ATM or Bank",
  "Pharmacy or Clinic",
  "Toilet",
  "Transport",
  "Shop",
  "Emergency",
] as const;

// Fake test data only — approximate coordinates around central Harar (~9.31, 42.12),
// spread a few hundred metres apart. Replace with field-verified data before publishing.
const TEST_ATTRACTIONS = [
  {
    slug: "test-jugol-gate-sample",
    nameEn: "TEST – Jugol Gate Sample",
    categoryName: "Gate",
    description: "Test data, replace with field-verified data",
    latitude: 9.31,
    longitude: 42.12,
  },
  {
    slug: "test-historic-house-sample",
    nameEn: "TEST – Historic House Sample",
    categoryName: "Historic House",
    description: "Test data, replace with field-verified data",
    latitude: 9.3125,
    longitude: 42.123,
  },
  {
    slug: "test-museum-sample",
    nameEn: "TEST – Museum Sample",
    categoryName: "Museum",
    description: "Test data, replace with field-verified data",
    latitude: 9.308,
    longitude: 42.1245,
  },
] as const;

// Fake test data only — approximate coordinates around central Harar (~9.31, 42.12).
// Replace with field-verified data before publishing.
const TEST_FACILITIES = [
  {
    name: "TEST – Sample Hotel",
    categoryName: "Hotel",
    latitude: 9.3112,
    longitude: 42.1185,
  },
  {
    name: "TEST – Sample Cafe",
    categoryName: "Cafe",
    latitude: 9.3092,
    longitude: 42.1218,
  },
  {
    name: "TEST – Sample Pharmacy",
    categoryName: "Pharmacy or Clinic",
    latitude: 9.3132,
    longitude: 42.121,
  },
] as const;

async function upsertCategory(name: string, type: CategoryType) {
  return prisma.category.upsert({
    where: { name_type: { name, type } },
    update: {},
    create: { name, type },
  });
}

async function main() {
  const attractionCategoryMap = new Map<string, number>();
  for (const name of ATTRACTION_CATEGORIES) {
    const category = await upsertCategory(name, CategoryType.ATTRACTION);
    attractionCategoryMap.set(name, category.id);
  }

  const facilityCategoryMap = new Map<string, number>();
  for (const name of FACILITY_CATEGORIES) {
    const category = await upsertCategory(name, CategoryType.FACILITY);
    facilityCategoryMap.set(name, category.id);
  }

  for (const item of TEST_ATTRACTIONS) {
    const categoryId = attractionCategoryMap.get(item.categoryName);
    if (!categoryId) {
      throw new Error(`Missing attraction category: ${item.categoryName}`);
    }

    await prisma.attraction.upsert({
      where: { slug: item.slug },
      update: {
        nameEn: item.nameEn,
        categoryId,
        description: item.description,
        latitude: item.latitude,
        longitude: item.longitude,
        source: "test data",
        status: Status.DRAFT,
      },
      create: {
        slug: item.slug,
        nameEn: item.nameEn,
        categoryId,
        description: item.description,
        latitude: item.latitude,
        longitude: item.longitude,
        source: "test data",
        status: Status.DRAFT,
      },
    });
  }

  for (const item of TEST_FACILITIES) {
    const categoryId = facilityCategoryMap.get(item.categoryName);
    if (!categoryId) {
      throw new Error(`Missing facility category: ${item.categoryName}`);
    }

    const existing = await prisma.facility.findFirst({
      where: { name: item.name, source: "test data" },
      select: { id: true },
    });

    if (existing) {
      await prisma.facility.update({
        where: { id: existing.id },
        data: {
          categoryId,
          latitude: item.latitude,
          longitude: item.longitude,
          source: "test data",
          status: Status.DRAFT,
        },
      });
    } else {
      await prisma.facility.create({
        data: {
          name: item.name,
          categoryId,
          latitude: item.latitude,
          longitude: item.longitude,
          source: "test data",
          status: Status.DRAFT,
        },
      });
    }
  }

  const adminEmail = process.env.ADMIN_EMAIL?.trim();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();

  if (!adminEmail || !adminPassword) {
    console.log(
      "Skipping admin creation: ADMIN_EMAIL or ADMIN_PASSWORD is missing in .env.",
    );
  } else {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await prisma.admin.upsert({
      where: { email: adminEmail },
      update: { passwordHash, role: "ADMIN" },
      create: {
        email: adminEmail,
        passwordHash,
        role: "ADMIN",
      },
    });
    console.log(`Admin upserted for email: ${adminEmail}`);
  }

  console.log(
    `Seeded ${ATTRACTION_CATEGORIES.length} attraction categories, ${FACILITY_CATEGORIES.length} facility categories, ${TEST_ATTRACTIONS.length} TEST attractions, and ${TEST_FACILITIES.length} TEST facilities.`,
  );
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

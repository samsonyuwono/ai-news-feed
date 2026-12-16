import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const seedsDirectory = path.join(import.meta.dirname, "seeds");

async function seed() {
  const databaseUrl =
    process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!databaseUrl)
    throw new Error(
      "DATABASE_URL_UNPOOLED or DATABASE_URL is not set (copy .env.example to .env)",
    );
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    const seedFiles = (await readdir(seedsDirectory))
      .filter((file) => file.endsWith(".sql"))
      .sort();
    for (const file of seedFiles) {
      await client.query(
        await readFile(path.join(seedsDirectory, file), "utf8"),
      );
      console.info(`seeded ${file}`);
    }
  } finally {
    await client.end();
  }
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});

import { PrismaClient } from "@prisma/client";
import { readFileSync } from "node:fs";

const prisma = new PrismaClient();
const data = JSON.parse(readFileSync(process.argv[2], "utf8"));

const order = ["User", "Prayer", "Media", "Step", "Unit", "Khutba", "Dua", "Azkar", "Tasbeeh", "Setting"];

for (const name of order) {
  const rows = data[name] ?? [];
  if (!rows.length) { console.log(name, 0); continue; }
  const model = name.charAt(0).toLowerCase() + name.slice(1);
  await prisma[model].createMany({ data: rows, skipDuplicates: true });
  console.log(name, rows.length);
}

await prisma.$disconnect();

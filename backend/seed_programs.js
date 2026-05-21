const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const courses = [
  {
    title: "Advanced GIS & Land Use Mapping",
    field: "Geographic Information Systems",
    goal: "Training in Geographic Information Systems for structural planning, data analysis, and city infrastructure tracking.",
    standard_duration: "3 Weeks"
  },
  {
    title: "Remote Sensing Data Processing",
    field: "Earth Observation & Data Analysis",
    goal: "Satellite image analysis for agricultural evaluation, environmental changes, and disaster risk assessment.",
    standard_duration: "4 Weeks"
  },
  {
    title: "GNSS Data Collection & Processing",
    field: "Satellite Navigation",
    goal: "Technical usage of Global Navigation Satellite Systems and CORS networks for high-precision land surveying.",
    standard_duration: "2 Weeks"
  },
  {
    title: "Aerial Surveying & Photogrammetry",
    field: "Aerospace Mapping",
    goal: "Mapping terrains via drone and aircraft-captured image rendering.",
    standard_duration: "3 Weeks"
  },
  {
    title: "LiDAR Data Processing",
    field: "Laser Scanning & Geographical Layouts",
    goal: "Analyzing 3D laser-scanned geographical layouts.",
    standard_duration: "4 Weeks"
  },
  {
    title: "Space Policy & Diplomacy",
    field: "Policy & Administration",
    goal: "Specialized administrative courses targeting regional space safety strategies, space management, and international cooperation rules.",
    standard_duration: "1 Week"
  }
];

async function seed() {
  console.log('Seeding predefined programs...');
  for (const course of courses) {
    await prisma.predefined_programs.upsert({
      where: { title: course.title },
      update: {},
      create: course
    });
    console.log(`Created: ${course.title}`);
  }
  console.log('Seeding complete!');
  process.exit(0);
}

seed().catch(e => {
  console.error(e);
  process.exit(1);
});

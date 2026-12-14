// Quick test script to check filtering logic
const pricingItems = [
  { name: "Preventive Maintenance Service for Water Pumps", category: "maintenance", description: "Routine inspection, cleaning, lubrication, and performance testing of water pump systems to prevent breakdowns." },
  { name: "Curative Maintenance Service for Water Pumps", category: "maintenance", description: "Repair and troubleshooting services for water pumps upon failure or malfunction." },
  { name: "Water Pump Spare Parts", category: "spare parts", description: "Assorted replacement parts for water pumps including seals, bearings, impellers, and gaskets." },
  { name: "Digital Content Creation Services", category: "digital services", description: "Professional services for creating digital content (e.g., videos, graphics, copywriting) as per the Call for Proposals" },
  { name: "Web Development Service", category: "web development", description: "Custom development of two websites for Adri Ventures and Serenity Residence" }
];

const tenderDetails = "Tender Notice for Hiring a Web Development Company to Develop Two Websites for Adri Ventures and Serenity Residence";
const requirements = "Development of two professional websites with responsive design, CMS integration, and SEO optimization";

console.log("\n=== PRICING ITEMS ===");
pricingItems.forEach((item, idx) => {
  console.log(`${idx}. ${item.name} [${item.category}] - ${item.description}`);
});

console.log("\n=== TENDER ===");
console.log(tenderDetails);
console.log(requirements);

console.log("\n=== EXPECTED RESULT ===");
console.log("Only item 4 (Web Development Service) should be selected");
console.log("Items 0, 1, 2 (water pumps) should be EXCLUDED");
console.log("Item 3 (digital content) is debatable - may or may not be included");

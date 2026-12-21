// Builds the vCard photo (wallet/photo.jpg) that /contact.vcf embeds.
// Usage: pnpm wallet-assets (only needed when public/avatar.png changes)
import sharp from "sharp";

await sharp("public/avatar.png").resize(256, 256, { fit: "cover", position: "top" }).jpeg({ quality: 80 }).toFile("wallet/photo.jpg");
console.log("✓ wallet/photo.jpg");

const sharp = require('sharp');
const fs = require('fs');

fs.mkdirSync('public/icons', { recursive: true });
fs.mkdirSync('public/screenshots', { recursive: true });

(async () => {
  try {
    // اگر لوگو ندارید، یک لوگوی موقت آبی می‌سازد
    let source = 'logo.png';
    if (!fs.existsSync(source)) {
      source = 'logo-temp.png';
      await sharp({ create: { width: 1024, height: 1024, channels: 4, background: { r: 139, g: 92, b: 246, alpha: 1 } } }).png().toFile(source);
    }

    // آیکون 192
    await sharp(source).resize(192, 192).png().toFile('public/icons/icon-192x192.png');
    // آیکون 512
    await sharp(source).resize(512, 512).png().toFile('public/icons/icon-512x512.png');
    // آیکون Maskable (با حاشیه امن)
    await sharp({ create: { width: 512, height: 512, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } } })
      .composite([{ input: await sharp(source).resize(410, 410).toBuffer(), top: 51, left: 51 }])
      .png().toFile('public/icons/icon-maskable-512x512.png');
    // اسکرین‌شات
    await sharp({ create: { width: 1080, height: 1920, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } } })
      .composite([{ input: await sharp(source).resize(800, 800).toBuffer(), top: 560, left: 140 }])
      .png().toFile('public/screenshots/home.png');

    if (source === 'logo-temp.png') fs.unlinkSync(source);
    console.log('✅ تصاویر با موفقیت ساخته شدند.');
  } catch (e) { console.error(e); }
})();

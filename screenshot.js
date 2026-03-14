import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  
  try {
    console.log('Navigating to http://localhost:5173/world/world_2008');
    await page.goto('http://localhost:5173/world/world_2008', { 
      waitUntil: 'networkidle0',
      timeout: 10000
    });
    
    // Wait a bit for any animations
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    console.log('Taking screenshot...');
    await page.screenshot({ 
      path: '/Users/a0/worldcraft/screenshot.png',
      fullPage: false
    });
    
    console.log('Screenshot saved to /Users/a0/worldcraft/screenshot.png');
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await browser.close();
  }
})();

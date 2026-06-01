import ZAI from 'z-ai-web-dev-sdk';

async function main() {
  const zai = await ZAI.create();
  
  const urls = [
    "https://www.seo.tn/prix-site-web-tunisie/",
    "https://www.houssinet.com/tarif-site-web-tunisie/",
    "https://www.mdweb.tn/prix-site-web-tunisie",
    "https://www.leoniweb.com/tarif-site-web-tunisie.html"
  ];
  
  for (const url of urls) {
    console.log(`\n========== READING: ${url} ==========\n`);
    try {
      const result = await zai.functions.invoke('page_reader', { url });
      console.log('Type:', typeof result);
      console.log('Keys:', result ? Object.keys(result) : 'null');
      if (result && result.data) {
        // Strip HTML tags for readability
        const text = result.data.html
          .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
          .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
          .replace(/<[^>]*>/g, ' ')
          .replace(/&nbsp;/g, ' ')
          .replace(/&amp;/g, '&')
          .replace(/&eacute;/g, 'é')
          .replace(/&egrave;/g, 'è')
          .replace(/&agrave;/g, 'à')
          .replace(/&ecirc;/g, 'ê')
          .replace(/&ocirc;/g, 'ô')
          .replace(/&ugrave;/g, 'ù')
          .replace(/&iuml;/g, 'ï')
          .replace(/&ccedil;/g, 'ç')
          .replace(/\s+/g, ' ')
          .trim();
        console.log('Title:', result.data.title);
        console.log('Content (first 5000 chars):', text.substring(0, 5000));
      } else {
        console.log('Raw result:', JSON.stringify(result).substring(0, 3000));
      }
    } catch (e) {
      console.log('Error:', e.message);
    }
  }
}

main().catch(console.error);

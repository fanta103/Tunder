import ZAI from 'z-ai-web-dev-sdk';

async function main() {
  const zai = await ZAI.create();
  
  const queries = [
    "prix site e-commerce tunisie 2024 TND",
    "tarif développement site web tunisie agence",
    "cout boutique en ligne tunisie",
    "prix site web tunisie 2025"
  ];
  
  for (const query of queries) {
    console.log(`\n=== SEARCH: ${query} ===\n`);
    try {
      const results = await zai.functions.invoke('web_search', { query, num: 10 });
      if (Array.isArray(results)) {
        results.forEach((r, i) => {
          console.log(`${i+1}. ${r.name}`);
          console.log(`   URL: ${r.url}`);
          console.log(`   Snippet: ${r.snippet}`);
          console.log('');
        });
      } else {
        console.log('Result:', JSON.stringify(results, null, 2));
      }
    } catch (e) {
      console.log('Error:', e.message);
    }
  }
}

main().catch(console.error);

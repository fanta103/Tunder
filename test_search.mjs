import ZAI from 'z-ai-web-dev-sdk';

async function main() {
  const zai = await ZAI.create();
  console.log('ZAI created, methods available:', Object.keys(zai));
  console.log('Functions:', zai.functions ? Object.keys(zai.functions) : 'none');
  
  try {
    const result = await zai.functions.invoke('web_search', { query: "test", num: 3 });
    console.log('Result type:', typeof result);
    console.log('Result:', JSON.stringify(result, null, 2));
  } catch (e) {
    console.log('Error:', e.message);
    console.log('Error stack:', e.stack);
  }
}

main().catch(console.error);

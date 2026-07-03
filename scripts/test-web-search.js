import { webSearch } from '../src/adk/tools/web_search.js';
(async () => {
  const res = await webSearch.execute({ query: 'Toronto weather', count: 3 });
  console.log(JSON.stringify(res, null, 2));
})();
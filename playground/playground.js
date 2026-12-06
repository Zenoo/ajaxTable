async function setup() {
  const response = await fetch('/inventory.json');
  if (!response.ok) throw new Error('Could not load the sample inventory.');

  const rows = await response.json();
  rows.sort(([first], [second]) => first.localeCompare(second));
  const body = document.querySelector('#local-table tbody');
  for (const row of rows) {
    const tr = body.insertRow();
    for (const value of row) tr.insertCell().textContent = value;
  }

  const options = {
    orderSort: 'asc',
    searchPlaceholders: ['Find a product', 'Find a category', 'Find a stock count'],
  };
  $('#local-table').ajaxTable(options);
  $('#ajax-table').ajaxTable({
    ...options,
    source: '/inventory',
    contentType: 'application/json',
    onReady() { document.querySelector('#ajax-status').textContent = 'Sample inventory loaded.'; },
  });
}

setup().catch((error) => {
  document.querySelector('#ajax-status').textContent = error.message;
});

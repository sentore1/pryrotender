/**
 * Shared helpers for building the AI proposal context from a user's
 * pricing catalogue, custom categories (with default margins), and
 * company documents (product attachments / certificates).
 */

export type CatalogueItem = {
  name: string;
  description?: string | undefined;
  unit?: string | undefined;
  unit_price: number;
  currency?: string | undefined;
  category?: string | undefined;
  margin_pct: number;
};

export type CompanyDoc = {
  name: string;
  doc_type: string;
  description?: string | undefined;
  file_url: string;
};

/**
 * Load the user's pricing items with an effective margin per item:
 * the item's own margin wins; otherwise the default margin of its
 * custom category applies.
 */
export async function loadCatalogueWithMargins(client: any, userId: string): Promise<CatalogueItem[]> {
  const [{ data: items }, { data: categories }] = await Promise.all([
    client
      .from('pricing_items')
      .select('name,description,unit,unit_price,currency,category,margin_pct')
      .eq('user_id', userId),
    client
      .from('pricing_categories')
      .select('name,default_margin_pct')
      .eq('user_id', userId),
  ]);

  const catMargins = new Map<string, number>(
    (categories || []).map((c: any) => [c.name, Number(c.default_margin_pct) || 0])
  );

  return (items || []).map((i: any) => ({
    name: i.name,
    description: i.description ?? undefined,
    unit: i.unit ?? undefined,
    unit_price: Number(i.unit_price) || 0,
    currency: i.currency ?? undefined,
    category: i.category ?? undefined,
    margin_pct:
      Number(i.margin_pct) > 0
        ? Number(i.margin_pct)
        : (catMargins.get(i.category) ?? 0),
  }));
}

/** Load the user's company documents for the proposal context. */
export async function loadCompanyDocuments(client: any, userId: string): Promise<CompanyDoc[]> {
  const { data } = await client
    .from('company_documents')
    .select('name,doc_type,description,file_url')
    .eq('user_id', userId)
    .order('created_at');
  return (data || []).map((d: any) => ({ ...d, description: d.description ?? undefined }));
}

/**
 * Group items per category for the prompt — so each tender/proposal
 * can be priced from the right category's prices and margins.
 */
export function formatCatalogueByCategory(items: CatalogueItem[]): string {
  if (!items.length) return '';
  const byCat = new Map<string, CatalogueItem[]>();
  for (const item of items) {
    const cat = item.category || 'goods';
    if (!byCat.has(cat)) byCat.set(cat, []);
    byCat.get(cat)!.push(item);
  }
  return [...byCat.entries()]
    .map(([cat, list]) => {
      const lines = list.map(item => {
        const finalPrice = item.margin_pct > 0
          ? item.unit_price * (1 + item.margin_pct / 100)
          : item.unit_price;
        const marginNote = item.margin_pct > 0
          ? ` (includes ${item.margin_pct}% margin → ${Math.round(finalPrice)} ${item.currency || 'RWF'})`
          : '';
        return `- ${item.name}${item.unit ? ` (${item.unit})` : ''}: ${item.unit_price} ${item.currency || 'RWF'}${marginNote}${item.description ? ` — ${item.description}` : ''}`;
      });
      return `### Category: ${cat}\n${lines.join('\n')}`;
    })
    .join('\n\n');
}

export const assetCategories = ['Brand kit', 'Logos', 'Cover photos', 'Photos', 'Documents', 'Marketing', 'Other', 'Print', 'Web', 'Social', 'Editable originals'] as const;
export type AssetCategory = typeof assetCategories[number];

export function suggestAssetCategory(name: string): AssetCategory {
  const readable = name.toLowerCase().replace(/[_-]/g, ' ');
  const ext = name.toLowerCase().split('.').at(-1);
  if (ext && ['psd', 'eps', 'ai', 'ttf', 'otf', 'woff', 'woff2', 'pptx'].includes(ext)) return 'Editable originals';
  if (/\b(logo|wordmark|monogram|logomark)\b/.test(readable)) return 'Logos';
  if (/\b(brand kit|brand guide|brand guidelines|style guide|identity manual)\b/.test(readable)) return 'Brand kit';
  if (/\b(cover|header)\b/.test(readable)) return 'Cover photos';
  if (/\b(print|cmyk|press ready|bleed|poster|flyer)\b/.test(readable)) return 'Print';
  if (/\b(social|instagram|facebook|linkedin|tiktok|reel)\b/.test(readable)) return 'Social';
  if (/\b(web|website|favicon)\b/.test(readable) || ext === 'webp') return 'Web';
  if (ext && ['jpg', 'jpeg', 'png'].includes(ext)) return 'Photos';
  if (ext === 'mp4') return 'Marketing';
  if (ext === 'zip') return 'Other';
  return 'Documents';
}

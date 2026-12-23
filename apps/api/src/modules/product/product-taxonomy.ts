export function getAgeStageLabel(slugs: string[] | null) {
  if (!slugs?.length || slugs.includes('moi-lua-tuoi')) return 'Mọi độ tuổi';
  if (slugs.includes('con-non')) return 'Nhỏ (< 1 tuổi)';
  if (slugs.includes('truong-thanh')) return 'Trưởng thành';
  return 'Lớn tuổi';
}

export function getUsageNeedLabel(
  groups: string[] | null,
  categorySlug: string,
) {
  const usageNeedGroups = groups ?? [];
  if (usageNeedGroups.includes('Dinh dưỡng')) return 'Dinh dưỡng';
  if (usageNeedGroups.includes('Vệ sinh')) return 'Vệ sinh';
  if (
    usageNeedGroups.some((group) =>
      group.toLocaleLowerCase('vi').includes('vui chơi'),
    )
  ) {
    return 'Đồ chơi';
  }

  if (/thuc-an|pate|banh-thuong/.test(categorySlug)) return 'Dinh dưỡng';
  if (/ve-sinh|cat-ve-sinh|sua-tam/.test(categorySlug)) return 'Vệ sinh';
  if (/do-choi/.test(categorySlug)) return 'Đồ chơi';
  return 'Phụ kiện';
}

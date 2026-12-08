export const MYTHIC_SKILLS = {
  kiem_de: [
    {
      id: 'van_kiem',
      label: 'Vạn Kiếm Quy Tông',
      shortLabel: 'Vạn Kiếm',
      iconKey: 'sword',
      duration: 3.2,
      reactCell: 8,
      isUltimate: false,
    },
    {
      id: 'nhat_kiem',
      label: 'Nhất Kiếm Bình Thiên Hạ',
      shortLabel: 'Nhất Kiếm',
      iconKey: 'swords',
      duration: 2.8,
      reactCell: 4,
      isUltimate: true,
    },
  ],
  cyber_striker: [
    {
      id: 'mua_ten_lua',
      label: 'Mưa Tên Lửa Từ Trường',
      shortLabel: 'Mưa Tên Lửa',
      iconKey: 'crosshair',
      duration: 3.0,
      reactCell: 1,
      isUltimate: false,
    },
    {
      id: 'phao_quy_dao',
      label: 'Pháo Quỹ Đạo Tối Thượng',
      shortLabel: 'Pháo Quỹ Đạo',
      iconKey: 'sparkles',
      duration: 2.8,
      reactCell: 8,
      isUltimate: true,
    },
  ],
  floral_fairy: [
    {
      id: 'bach_hoa',
      label: 'Bách Hoa Vũ Bão',
      shortLabel: 'Bách Hoa',
      iconKey: 'flower',
      duration: 3.0,
      reactCell: 2,
      isUltimate: false,
    },
    {
      id: 'linh_lan_thanh_vuc',
      label: 'Thánh Vực Linh Lan',
      shortLabel: 'Thánh Vực',
      iconKey: 'sparkles',
      duration: 3.0,
      reactCell: 8,
      isUltimate: true,
    },
  ],
  chrono_celestia: [
    {
      id: 'thoi_khong_ngung_dong',
      label: 'Thời Không Ngưng Đọng',
      shortLabel: 'Ngưng Đọng',
      iconKey: 'clock',
      duration: 3.0,
      reactCell: 1,
      isUltimate: false,
    },
    {
      id: 'thien_ha_tinh_vuc',
      label: 'Tinh Hà Sụp Đổ',
      shortLabel: 'Tinh Hà',
      iconKey: 'orbit',
      duration: 3.0,
      reactCell: 8,
      isUltimate: true,
    },
  ],
};

export const SKILL_LOOKUP = Object.values(MYTHIC_SKILLS)
  .flat()
  .reduce((acc, skill) => {
    acc[skill.id] = skill;
    return acc;
  }, {});

export function getMythicSkills(mascotId) {
  if (!mascotId) return [];
  const key = String(mascotId).trim().toLowerCase().replace(/-/g, '_');
  return MYTHIC_SKILLS[key] || [];
}

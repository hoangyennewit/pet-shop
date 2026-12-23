import type { ProductSectionDto, ProductType, Species } from '@pet-shop/shared';

export const CATEGORIES = [
  { slug: 'thuc-an', name: 'Thức ăn', emoji: '🍖', description: 'Thức ăn hạt, pate và snack dinh dưỡng cho chó mèo' },
  { slug: 'do-choi', name: 'Đồ chơi', emoji: '🎾', description: 'Đồ chơi vận động và giải trí giúp thú cưng vui khỏe' },
  { slug: 'nha-chuong', name: 'Nhà & chuồng', emoji: '🏠', description: 'Ổ nằm, nhà, chuồng và balo vận chuyển thoải mái' },
  { slug: 've-sinh', name: 'Vệ sinh', emoji: '🧼', description: 'Sữa tắm, cát vệ sinh, khay và dụng cụ chăm sóc' },
  { slug: 'phu-kien', name: 'Phụ kiện', emoji: '🎀', description: 'Vòng cổ, dây dắt, quần áo và phụ kiện xinh xắn' },
  { slug: 'dich-vu', name: 'Dịch vụ', emoji: '💆', description: 'Spa, cắt tỉa, tiêm phòng và khám sức khỏe định kỳ' },
];

export const DEMO_PROMOTIONS = [
  { code: 'SHIPFREE01', name: 'Miễn phí vận chuyển', type: 'FREE_SHIP', value: 50000, maxDiscount: 50000, minOrder: 0 },
  { code: 'SHIPFREE02', name: 'Miễn phí vận chuyển đơn từ 100.000đ', type: 'FREE_SHIP', value: 50000, maxDiscount: 50000, minOrder: 100000 },
  { code: 'SHIPFREE03', name: 'Miễn phí vận chuyển đơn từ 150.000đ', type: 'FREE_SHIP', value: 50000, maxDiscount: 50000, minOrder: 150000 },
  { code: 'SHIPFREE04', name: 'Miễn phí vận chuyển đơn từ 200.000đ', type: 'FREE_SHIP', value: 50000, maxDiscount: 50000, minOrder: 200000 },
  { code: 'SHIPFREE05', name: 'Miễn phí vận chuyển đơn từ 250.000đ', type: 'FREE_SHIP', value: 50000, maxDiscount: 50000, minOrder: 250000 },
  { code: 'SHIPFREE06', name: 'Miễn phí vận chuyển đơn từ 300.000đ', type: 'FREE_SHIP', value: 50000, maxDiscount: 50000, minOrder: 300000 },
  { code: 'SHIPFREE07', name: 'Miễn phí vận chuyển đơn từ 400.000đ', type: 'FREE_SHIP', value: 50000, maxDiscount: 50000, minOrder: 400000 },
  { code: 'SHIPFREE08', name: 'Miễn phí vận chuyển đơn từ 500.000đ', type: 'FREE_SHIP', value: 50000, maxDiscount: 50000, minOrder: 500000 },
  { code: 'SHIPFREE09', name: 'Miễn phí vận chuyển đơn từ 600.000đ', type: 'FREE_SHIP', value: 50000, maxDiscount: 50000, minOrder: 600000 },
  { code: 'SHIPFREE10', name: 'Miễn phí vận chuyển đơn từ 800.000đ', type: 'FREE_SHIP', value: 50000, maxDiscount: 50000, minOrder: 800000 },
  { code: 'PAWJOY5', name: 'Giảm 5% toàn đơn', type: 'PERCENT', value: 5, maxDiscount: 50000, minOrder: 100000 },
  { code: 'PAWJOY10', name: 'Giảm 10% toàn đơn', type: 'PERCENT', value: 10, maxDiscount: 80000, minOrder: 250000 },
  { code: 'PAWJOY15', name: 'Giảm 15% toàn đơn', type: 'PERCENT', value: 15, maxDiscount: 100000, minOrder: 500000 },
  { code: 'PAWJOY20', name: 'Giảm 20% toàn đơn', type: 'PERCENT', value: 20, maxDiscount: 150000, minOrder: 800000 },
  { code: 'PAWJOY25', name: 'Giảm 25% toàn đơn', type: 'PERCENT', value: 25, maxDiscount: 200000, minOrder: 1000000 },
  { code: 'DOG50K', name: 'Giảm 50.000đ cho đơn từ 200.000đ', type: 'FIXED', value: 50000, maxDiscount: null, minOrder: 200000 },
  { code: 'CAT80K', name: 'Giảm 80.000đ cho đơn từ 400.000đ', type: 'FIXED', value: 80000, maxDiscount: null, minOrder: 400000 },
  { code: 'PET100K', name: 'Giảm 100.000đ cho đơn từ 600.000đ', type: 'FIXED', value: 100000, maxDiscount: null, minOrder: 600000 },
  { code: 'WOOF12', name: 'Giảm 12% toàn đơn', type: 'PERCENT', value: 12, maxDiscount: 120000, minOrder: 300000 },
  { code: 'MEOW10', name: 'Giảm 10% toàn đơn', type: 'PERCENT', value: 10, maxDiscount: 100000, minOrder: 300000 },
] as const;

type V = [label: string, price: number, oldPrice: number | null, stock: number | null];
interface Def {
  slug: string;
  name: string;
  brand: string;
  type: ProductType;
  species: Species;
  cat: string;
  emoji: string;
  desc: string;
  variants: V[];
}

export const PRODUCTS: Def[] = [
  // Thức ăn
  { slug: 'hat-royal-canin-medium-adult', name: 'Hạt Royal Canin Medium Adult cho chó trưởng thành', brand: 'Royal Canin', type: 'product', species: 'dog', cat: 'thuc-an', emoji: '🥣',
    desc: 'Công thức cân bằng dinh dưỡng cho chó trưởng thành giống vừa, hỗ trợ tiêu hóa và hệ miễn dịch.', variants: [['1 kg', 185000, 205000, 60], ['4 kg', 640000, 720000, 35], ['10 kg', 1450000, null, 12]] },
  { slug: 'hat-pedigree-bo-rau-cu', name: 'Hạt Pedigree vị bò và rau củ', brand: 'Pedigree', type: 'product', species: 'dog', cat: 'thuc-an', emoji: '🍗',
    desc: 'Hạt khô giá phải chăng, giàu protein, bổ sung vitamin và khoáng chất cho chó mọi lứa tuổi.', variants: [['400 g', 45000, null, 120], ['1,5 kg', 135000, 150000, 80], ['3 kg', 250000, null, 40]] },
  { slug: 'pate-ganador-ga-nuong-cho', name: 'Pate Ganador gà nướng cho chó', brand: 'Ganador', type: 'product', species: 'dog', cat: 'thuc-an', emoji: '🥫',
    desc: 'Pate mềm thơm, dễ ăn, giúp tăng cảm giác ngon miệng cho chó biếng ăn.', variants: [['Lon 400 g', 38000, null, 150], ['Thùng 12 lon', 420000, 456000, 20]] },
  { slug: 'banh-thuong-whimzees-chong-hoi-mieng', name: 'Bánh thưởng Whimzees làm sạch răng', brand: 'Whimzees', type: 'product', species: 'dog', cat: 'thuc-an', emoji: '🦴',
    desc: 'Snack hình xương từ nguyên liệu thực vật giúp giảm mảng bám và hôi miệng.', variants: [['Size S (12 cái)', 210000, null, 45], ['Size M (6 cái)', 195000, 215000, 38]] },
  { slug: 'hat-me-o-kitten-cho-meo-con', name: 'Hạt ME-O Kitten cho mèo con', brand: 'ME-O', type: 'product', species: 'cat', cat: 'thuc-an', emoji: '🐟',
    desc: 'Hạt mềm giàu DHA, hỗ trợ phát triển não bộ và xương chắc khỏe cho mèo dưới 12 tháng.', variants: [['400 g', 58000, null, 90], ['1,2 kg', 150000, 165000, 55]] },
  { slug: 'hat-whiskas-ca-thu-meo-lon', name: 'Hạt Whiskas vị cá thu cho mèo trưởng thành', brand: 'Whiskas', type: 'product', species: 'cat', cat: 'thuc-an', emoji: '🐠',
    desc: 'Hương vị cá thu quen thuộc, bổ sung taurine tốt cho mắt và tim mạch.', variants: [['480 g', 62000, null, 100], ['1,2 kg', 140000, 155000, 70], ['7 kg', 780000, null, 14]] },
  { slug: 'pate-sheba-cá-ngừ-meo', name: 'Pate Sheba cá ngừ cao cấp cho mèo', brand: 'Sheba', type: 'product', species: 'cat', cat: 'thuc-an', emoji: '🥫',
    desc: 'Pate dạng sốt mềm mịn từ cá ngừ tươi, phù hợp mèo kén ăn.', variants: [['Gói 70 g', 18000, null, 200], ['Hộp 12 gói', 205000, 216000, 30]] },
  { slug: 'snack-creamy-treats-meo', name: 'Súp thưởng Creamy Treats cho mèo', brand: 'Inaba', type: 'product', species: 'cat', cat: 'thuc-an', emoji: '🍥',
    desc: 'Súp kem dạng tuýp, mèo mê tít, dùng làm phần thưởng hoặc bổ sung nước.', variants: [['Hộp 4 thanh', 35000, null, 160], ['Hộp 20 thanh', 150000, 165000, 60]] },
  // Đồ chơi
  { slug: 'bong-cao-su-gai-cho-cho', name: 'Bóng cao su gai cho chó', brand: 'PawJoy', type: 'product', species: 'dog', cat: 'do-choi', emoji: '🎾',
    desc: 'Bóng cao su tự nhiên có gai massage nướu, bền, nảy tốt cho trò ném bắt.', variants: [['Size S', 49000, null, 80], ['Size M', 69000, null, 70], ['Size L', 89000, 99000, 40]] },
  { slug: 'day-thung-gam-nhai-cho', name: 'Dây thừng gặm nhai cho chó', brand: 'Kong', type: 'product', species: 'dog', cat: 'do-choi', emoji: '🪢',
    desc: 'Dây cotton bện chắc chắn giúp chó giải tỏa năng lượng và làm sạch răng.', variants: [['Dài 25 cm', 59000, null, 65], ['Dài 40 cm', 85000, null, 50]] },
  { slug: 'xuong-gam-silicone-cho', name: 'Xương gặm silicone đa năng', brand: 'Nylabone', type: 'product', species: 'dog', cat: 'do-choi', emoji: '🦴',
    desc: 'Chất liệu silicone an toàn thực phẩm, chịu lực cắn, hương thịt xông khói.', variants: [['Nhỏ', 79000, null, 55], ['Lớn', 129000, 149000, 30]] },
  { slug: 'can-cau-long-vu-cho-meo', name: 'Cần câu lông vũ cho mèo', brand: 'PawJoy', type: 'product', species: 'cat', cat: 'do-choi', emoji: '🪶',
    desc: 'Cần câu có chuông và lông vũ kích thích bản năng săn mồi, tăng vận động.', variants: [['1 cần', 39000, null, 120], ['Combo 3 đầu thay thế', 69000, 79000, 90]] },
  { slug: 'chuot-bong-catnip-meo', name: 'Chuột bông catnip', brand: 'Petstages', type: 'product', species: 'cat', cat: 'do-choi', emoji: '🐭',
    desc: 'Chuột bông nhồi catnip tự nhiên, an toàn, giúp mèo thư giãn và vui đùa.', variants: [['Set 3 con', 45000, null, 140], ['Set 6 con', 79000, 90000, 75]] },
  { slug: 'duong-ham-ong-cho-meo', name: 'Đường hầm gấp gọn cho mèo', brand: 'PawJoy', type: 'product', species: 'cat', cat: 'do-choi', emoji: '🕳️',
    desc: 'Đường hầm vải 2 lối, gấp gọn dễ cất, có bóng treo giải trí.', variants: [['1 đường hầm', 119000, 139000, 35]] },
  // Nhà & chuồng
  { slug: 'o-nam-tron-long-cuu-cho-cho', name: 'Ổ nằm tròn lông cừu cho chó', brand: 'PawJoy', type: 'product', species: 'dog', cat: 'nha-chuong', emoji: '🛏️',
    desc: 'Ổ nệm dày dặn, lông cừu mềm ấm, chống trượt, giặt máy được.', variants: [['Size S (50 cm)', 220000, null, 30], ['Size M (65 cm)', 320000, 360000, 25], ['Size L (80 cm)', 450000, null, 12]] },
  { slug: 'chuong-sat-gap-gon-cho-cho', name: 'Chuồng sắt gấp gọn cho chó', brand: 'Ferplast', type: 'product', species: 'dog', cat: 'nha-chuong', emoji: '🏠',
    desc: 'Chuồng sơn tĩnh điện chống gỉ, có khay nhựa, dễ gấp gọn khi di chuyển.', variants: [['60 x 45 cm', 480000, null, 15], ['90 x 60 cm', 790000, 850000, 10]] },
  { slug: 'nha-go-cho-meo-2-tang', name: 'Nhà gỗ 2 tầng cho mèo', brand: 'PawJoy', type: 'product', species: 'cat', cat: 'nha-chuong', emoji: '🏡',
    desc: 'Nhà gỗ thông 2 tầng có cửa sổ và cột cào, đệm nằm tháo rời.', variants: [['Màu gỗ tự nhiên', 890000, 990000, 8], ['Màu trắng kem', 920000, null, 6]] },
  { slug: 'balo-phi-hanh-gia-cho-meo', name: 'Balo phi hành gia vận chuyển mèo', brand: 'Catlife', type: 'product', species: 'cat', cat: 'nha-chuong', emoji: '🎒',
    desc: 'Balo cửa sổ trong suốt thoáng khí, chịu tải 8 kg, đai đeo êm vai.', variants: [['Xanh dương', 360000, null, 20], ['Hồng pastel', 360000, null, 18]] },
  // Vệ sinh
  { slug: 'sua-tam-hypoallergenic-cho', name: 'Sữa tắm dịu nhẹ cho chó da nhạy cảm', brand: 'Virbac', type: 'product', species: 'dog', cat: 've-sinh', emoji: '🧴',
    desc: 'Công thức không xà phòng, pH cân bằng, dưỡng lông mượt và giảm ngứa.', variants: [['250 ml', 135000, null, 60], ['500 ml', 230000, 255000, 40]] },
  { slug: 'khan-uot-ve-sinh-thu-cung', name: 'Khăn ướt vệ sinh thú cưng', brand: 'PawJoy', type: 'product', species: 'dog', cat: 've-sinh', emoji: '🧻',
    desc: 'Khăn ướt không cồn, lau chân, lau mắt và làm sạch nhanh sau khi đi dạo.', variants: [['Gói 80 tờ', 49000, null, 150], ['Combo 3 gói', 129000, 147000, 80]] },
  { slug: 'cat-ve-sinh-bentonite-meo', name: 'Cát vệ sinh Bentonite hương chanh', brand: 'Cature', type: 'product', species: 'cat', cat: 've-sinh', emoji: '🧂',
    desc: 'Vón cục nhanh, khử mùi tốt, ít bụi, an toàn cho mèo và người dùng.', variants: [['5 L', 85000, null, 100], ['10 L', 160000, 175000, 70], ['Combo 3 bao 10 L', 450000, 525000, 20]] },
  { slug: 'khay-ve-sinh-co-nap-meo', name: 'Khay vệ sinh có nắp cho mèo', brand: 'Catidea', type: 'product', species: 'cat', cat: 've-sinh', emoji: '🚽',
    desc: 'Khay kín chống văng cát, có cửa mở và xẻng đi kèm, dễ vệ sinh.', variants: [['Size M', 320000, null, 25], ['Size L', 420000, 460000, 15]] },
  { slug: 'luoc-chai-long-cho-meo', name: 'Lược chải lông rụng 2 mặt', brand: 'PawJoy', type: 'product', species: 'cat', cat: 've-sinh', emoji: '🪮',
    desc: 'Một mặt gỡ rối, một mặt lấy lông rụng, tay cầm chống trượt.', variants: [['1 cái', 69000, null, 90]] },
  // Phụ kiện
  { slug: 'vong-co-day-dat-reflective-cho', name: 'Bộ vòng cổ và dây dắt phản quang cho chó', brand: 'Ruffwear', type: 'product', species: 'dog', cat: 'phu-kien', emoji: '🦮',
    desc: 'Chất liệu dù bền, viền phản quang an toàn khi đi dạo buổi tối.', variants: [['Size S', 165000, null, 50], ['Size M', 195000, null, 45], ['Size L', 225000, 245000, 30]] },
  { slug: 'ao-hoodie-ham-ho-cho', name: 'Áo hoodie nỉ ấm cho chó', brand: 'PawJoy', type: 'product', species: 'dog', cat: 'phu-kien', emoji: '👕',
    desc: 'Nỉ bông mềm, có mũ, giữ ấm mùa lạnh, nhiều size cho các giống chó.', variants: [['Size S', 120000, null, 40], ['Size M', 140000, null, 40], ['Size L', 160000, 180000, 25]] },
  { slug: 'vong-co-chuong-nho-meo', name: 'Vòng cổ chuông nhỏ cho mèo', brand: 'PawJoy', type: 'product', species: 'cat', cat: 'phu-kien', emoji: '🔔',
    desc: 'Vòng cổ có khóa an toàn tự bung, gắn chuông nhỏ giúp tìm mèo dễ dàng.', variants: [['Hồng', 39000, null, 110], ['Xanh mint', 39000, null, 100], ['Vàng', 39000, null, 95]] },
  { slug: 'bat-an-cao-su-chong-nuot-nhanh', name: 'Bát ăn chống nuốt nhanh', brand: 'Outward Hound', type: 'product', species: 'dog', cat: 'phu-kien', emoji: '🥣',
    desc: 'Thiết kế mê cung giúp thú cưng ăn chậm, hạn chế đầy hơi và nôn trớ.', variants: [['Size S', 99000, null, 40], ['Size L', 149000, 169000, 30]] },
  // Dịch vụ
  { slug: 'spa-tam-say-cho', name: 'Spa tắm sấy cho chó', brand: 'PawJoy Spa', type: 'service', species: 'dog', cat: 'dich-vu', emoji: '🛁',
    desc: 'Tắm bằng sữa tắm chuyên dụng, sấy khô, vệ sinh tai, cắt móng và chải lông thơm tho.', variants: [['Dưới 5 kg', 150000, null, null], ['5 - 10 kg', 220000, null, null], ['Trên 10 kg', 320000, 350000, null]] },
  { slug: 'cat-tia-tao-kieu-cho', name: 'Cắt tỉa tạo kiểu cho chó', brand: 'PawJoy Spa', type: 'service', species: 'dog', cat: 'dich-vu', emoji: '✂️',
    desc: 'Cắt tỉa lông theo giống và sở thích, bao gồm tắm sấy và vệ sinh cơ bản.', variants: [['Dưới 5 kg', 250000, null, null], ['5 - 10 kg', 350000, null, null], ['Trên 10 kg', 480000, 520000, null]] },
  { slug: 'tiem-phong-5-benh-cho', name: 'Tiêm phòng 5 bệnh cho chó', brand: 'PawJoy Vet', type: 'service', species: 'dog', cat: 'dich-vu', emoji: '💉',
    desc: 'Mũi tiêm phòng Care, Parvo, viêm gan, ho cũi và Parainfluenza do bác sĩ thú y thực hiện.', variants: [['Mũi lẻ', 280000, null, null], ['Gói 3 mũi', 790000, 840000, null]] },
  { slug: 'spa-tam-say-meo', name: 'Spa tắm sấy cho mèo', brand: 'PawJoy Spa', type: 'service', species: 'cat', cat: 'dich-vu', emoji: '🛁',
    desc: 'Tắm nhẹ nhàng trong phòng riêng yên tĩnh, sấy khô, cắt móng và vệ sinh tai.', variants: [['Mèo lông ngắn', 170000, null, null], ['Mèo lông dài', 240000, 260000, null]] },
  { slug: 'kham-suc-khoe-dinh-ky-meo', name: 'Khám sức khỏe định kỳ cho mèo', brand: 'PawJoy Vet', type: 'service', species: 'cat', cat: 'dich-vu', emoji: '🩺',
    desc: 'Khám tổng quát, kiểm tra răng miệng, cân nặng và tư vấn dinh dưỡng bởi bác sĩ thú y.', variants: [['Khám cơ bản', 150000, null, null], ['Khám + xét nghiệm máu', 550000, 600000, null]] },
  { slug: 'tiem-phong-3-benh-meo', name: 'Tiêm phòng 3 bệnh cho mèo', brand: 'PawJoy Vet', type: 'service', species: 'cat', cat: 'dich-vu', emoji: '💉',
    desc: 'Phòng bệnh giảm bạch cầu, viêm mũi khí quản và Calicivirus cho mèo từ 8 tuần tuổi.', variants: [['Mũi lẻ', 260000, null, null], ['Gói 2 mũi', 480000, 520000, null]] },
];

const SECTION_BY_CAT: Record<string, { title: string; body: string }> = {
  'thuc-an': { title: 'Hướng dẫn cho ăn', body: 'Chia khẩu phần thành 2 - 3 bữa mỗi ngày theo cân nặng ghi trên bao bì. Luôn có sẵn nước sạch và chuyển đổi thức ăn từ từ trong 5 - 7 ngày.' },
  'do-choi': { title: 'An toàn khi sử dụng', body: 'Luôn giám sát khi thú cưng chơi. Thay mới khi đồ chơi bị nứt, rách hoặc có mảnh nhỏ có thể nuốt phải.' },
  'nha-chuong': { title: 'Vệ sinh và bảo quản', body: 'Vệ sinh định kỳ bằng khăn ẩm hoặc giặt nhẹ nếu có thể tháo rời. Đặt ở nơi khô ráo, tránh ánh nắng trực tiếp.' },
  've-sinh': { title: 'Hướng dẫn sử dụng', body: 'Làm theo hướng dẫn trên bao bì, tránh để sản phẩm dính vào mắt. Bảo quản nơi khô thoáng, để xa tầm tay trẻ em.' },
  'phu-kien': { title: 'Lưu ý chọn size', body: 'Đo vòng cổ hoặc vòng ngực của thú cưng và chọn size theo bảng kích thước; nên chừa khoảng hở vừa hai ngón tay.' },
  'dich-vu': { title: 'Quy trình dịch vụ', body: 'Kiểm tra sức khỏe ban đầu, thực hiện dịch vụ bởi nhân viên được đào tạo và bàn giao kèm hướng dẫn chăm sóc sau dịch vụ.' },
};

export function sectionsFor(def: { type: ProductType; cat: string; desc: string }): ProductSectionDto[] {
  const extra = SECTION_BY_CAT[def.cat];
  const policy =
    def.type === 'service'
      ? { title: 'Đặt lịch và hủy lịch', body: 'Cửa hàng sẽ liên hệ xác nhận lịch hẹn trong vòng 24 giờ. Có thể hủy hoặc đổi lịch miễn phí trước giờ hẹn 24 giờ.' }
      : { title: 'Giao hàng và đổi trả', body: 'Miễn phí giao hàng cho đơn từ 500.000đ. Đổi trả trong 7 ngày nếu sản phẩm lỗi hoặc không đúng mô tả, còn nguyên bao bì.' };
  return [{ title: 'Mô tả', body: def.desc }, extra, policy];
}

export interface DemoOrderSpec {
  status: 'pending' | 'processing' | 'shipping' | 'delivered' | 'cancelled';
  daysAgo: number;
  lines: [productSlug: string, variantLabel: string, quantity: number][];
  payment: 'bank_transfer' | 'cod';
  note?: string;
}

export const DEMO_ORDERS: DemoOrderSpec[] = [
  { status: 'delivered', daysAgo: 21, payment: 'bank_transfer', lines: [['hat-royal-canin-medium-adult', '4 kg', 1], ['bong-cao-su-gai-cho-cho', 'Size M', 2]] },
  { status: 'delivered', daysAgo: 12, payment: 'cod', lines: [['cat-ve-sinh-bentonite-meo', '10 L', 2]] },
  { status: 'cancelled', daysAgo: 9, payment: 'cod', note: 'Đặt nhầm sản phẩm', lines: [['ao-hoodie-ham-ho-cho', 'Size M', 1]] },
  { status: 'shipping', daysAgo: 1, payment: 'bank_transfer', note: 'Gọi trước khi giao giúp mình', lines: [['hat-whiskas-ca-thu-meo-lon', '1,2 kg', 2], ['chuot-bong-catnip-meo', 'Set 3 con', 1]] },
  { status: 'processing', daysAgo: 1, payment: 'cod', lines: [['spa-tam-say-cho', '5 - 10 kg', 1]] },
  { status: 'pending', daysAgo: 0, payment: 'bank_transfer', lines: [['o-nam-tron-long-cuu-cho-cho', 'Size M (65 cm)', 1], ['vong-co-day-dat-reflective-cho', 'Size M', 1]] },
];

/** Danh sách ảnh mặt phố (tách riêng để kho ảnh nạp được mà không vòng phụ thuộc) */
export const SHOPS = [['PHỞ BÒ GIA TRUYỀN', 'pho'], ['BÚN CHẢ HÀ NỘI', 'pho', 1], ['CÀ PHÊ TRỨNG', 'cafe'], ['NHÀ THUỐC', 'pharmacy'], ['BÁNH MÌ PHỐ CỔ', 'banhmi'], ['TƠ LỤA', 'silk'], ['VÀNG BẠC', 'gold'], ['CHÈ - KEM', 'cafe', 1], ['TẠP HÓA CÔ LAN', 'grocery'], ['BIA HƠI', 'grocery', 1], ['HIỆU SÁCH', 'books'], ['GIÀY DA', 'shoes'], ['QUÀ LƯU NIỆM', 'souvenir'], ['CHO THUÊ CỬA HÀNG', 'closed'], ['ĐIỆN THOẠI', 'phone'], ['XÔI YẾN', 'banhmi', 1]];
/** ảnh gian nhà tầng trên: nhà ống (6 mẫu + 1 chung cư cũ) rồi kiểu Pháp */
export const UPS = ['shutter1', 'shutter2', 'shutter3', 'glass1', 'glass2', 'old1', 'flat1', 'shutter1', 'shutter3', 'glass1', 'french1', 'french2', 'french3', 'french1', 'french2', 'french3']; export const UP = { tube: [16, 25], french: [26, 31] };
export const STREET = [...new Set(SHOPS.map((q) => 'shop_' + q[1])), ...new Set(UPS.map((q) => 'up_' + q))];

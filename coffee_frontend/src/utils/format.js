// export function formatVND(amount) {
//     const num = Number(amount);
//     if (!Number.isFinite(num)) return "0 VNĐ";
//     return `${new Intl.NumberFormat("vi-VN").format(num)} VNĐ`;
// }

// export function formatPoint(point) {
//     const num = Number(point);
//     if (!Number.isFinite(num)) return "0 điểm";
//     return `${new Intl.NumberFormat("vi-VN").format(num)} điểm`;
// }

// export function formatDateTime(dateStr) {
//     if (!dateStr) return "—";
//     const d = new Date(dateStr);
//     if (Number.isNaN(d.getTime())) return "—";
//     return d.toLocaleString("vi-VN", {
//         day: "2-digit",
//         month: "2-digit",
//         year: "numeric",
//         hour: "2-digit",
//         minute: "2-digit"
//     });
// }
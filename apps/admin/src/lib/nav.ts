import {
  BarChart3, Boxes, ClipboardCheck, ClipboardList, FileText, FolderTree, Image as ImageIcon, LayoutDashboard, type LucideIcon, Megaphone, Mic2, MonitorPlay,
  Newspaper, Package, PackagePlus, Radio, ReceiptText, ScrollText, Settings, ShieldCheck, Tags, Truck, UserCog, Users,
} from 'lucide-react';
import { Permission } from '@b2b/shared';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  perm?: Permission;
  /** Live counter shown next to the label. */
  badge?: 'pendingReceipts';
}
export interface NavGroup {
  label: string;
  items: NavItem[];
}

const P = Permission;
export const NAV: NavGroup[] = [
  {
    label: 'Tổng quan',
    items: [
      { href: '/', label: 'Bảng điều khiển', icon: LayoutDashboard, perm: P.DashboardView },
      { href: '/bao-cao', label: 'Báo cáo', icon: BarChart3, perm: P.ReportView },
    ],
  },
  {
    label: 'Nhập hàng',
    items: [
      { href: '/nhap-hang', label: 'Lô hàng của tôi', icon: PackagePlus, perm: P.ReceiptWrite },
      { href: '/duyet-nhap-hang', label: 'Duyệt lô nhập', icon: ClipboardCheck, perm: P.ReceiptApprove, badge: 'pendingReceipts' },
    ],
  },
  {
    label: 'Bán hàng',
    items: [
      { href: '/don-hang', label: 'Đơn hàng', icon: ReceiptText, perm: P.OrderRead },
      { href: '/bao-gia', label: 'Yêu cầu báo giá', icon: ClipboardList, perm: P.RfqRead },
      { href: '/khach-hang', label: 'Khách hàng', icon: Users, perm: P.CustomerRead },
    ],
  },
  {
    label: 'Sản phẩm',
    items: [
      { href: '/san-pham', label: 'Sản phẩm', icon: Package, perm: P.CatalogRead },
      { href: '/danh-muc', label: 'Danh mục', icon: FolderTree, perm: P.CatalogRead },
      { href: '/thuong-hieu', label: 'Thương hiệu', icon: Tags, perm: P.CatalogRead },
      { href: '/ton-kho', label: 'Tồn kho', icon: Boxes, perm: P.InventoryRead },
      { href: '/nha-cung-cap', label: 'Nhà cung cấp', icon: Truck, perm: P.SupplierRead },
    ],
  },
  {
    label: 'Marketing',
    items: [
      { href: '/marketing/bai-dang', label: 'Bài đăng MXH', icon: Megaphone, perm: P.MarketingRead },
      { href: '/marketing/quang-cao', label: 'Quảng cáo', icon: MonitorPlay, perm: P.AdsManage },
      { href: '/marketing/noi-dung-ai', label: 'Nội dung AI', icon: ScrollText, perm: P.MarketingRead },
      { href: '/marketing/kenh', label: 'Kênh', icon: Radio, perm: P.MarketingRead },
      { href: '/marketing/brand-voice', label: 'Brand voice', icon: Mic2, perm: P.MarketingRead },
    ],
  },
  {
    label: 'Nội dung',
    items: [
      { href: '/noi-dung/banner', label: 'Banner', icon: ImageIcon, perm: P.CmsWrite },
      { href: '/noi-dung/trang', label: 'Trang', icon: FileText, perm: P.CmsWrite },
      { href: '/noi-dung/bai-viet', label: 'Bài viết', icon: Newspaper, perm: P.CmsWrite },
    ],
  },
  {
    label: 'Hệ thống',
    items: [
      { href: '/he-thong/nhan-vien', label: 'Nhân viên', icon: UserCog, perm: P.StaffManage },
      { href: '/he-thong/vai-tro', label: 'Vai trò', icon: ShieldCheck, perm: P.StaffManage },
      { href: '/he-thong/nhat-ky', label: 'Nhật ký', icon: ScrollText, perm: P.AuditView },
      { href: '/he-thong/cai-dat', label: 'Cài đặt', icon: Settings, perm: P.DashboardView },
    ],
  },
];

export const ROLE_LABEL: Record<string, string> = { OWNER: 'Chủ doanh nghiệp', SALES: 'Kinh doanh', WAREHOUSE: 'Kho', MARKETING: 'Marketing', IMPORTER: 'Nhập hàng' };

/** Landing page: the first menu entry the user may open. */
export const homePath = (can: (perm: Permission) => boolean) => NAV.flatMap((g) => g.items).find((i) => !i.perm || can(i.perm))?.href ?? '/';

import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  TrendingUp, Users, Coffee, ListFilter, Plus, Trash2,
  Edit3, ShieldCheck, Power, RefreshCw, BarChart2,
  Calendar, Check, UserPlus, FileSpreadsheet, PlayCircle, Sparkles, Clock,
  Percent, Image as ImageIcon, Upload, CloudUpload, Copy, Download, ExternalLink, X
} from 'lucide-react';
import { ItemImage } from './ItemImage';
import { PointsAdjustModal } from './PointsAdjustModal';
import { AnimatedCounter } from './AnimatedCounter';
import { mockDb } from '../mockDb';

export const AdminDashboard = () => {
  const {
    menuItems,
    orders,
    users,
    transactions,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    togglePopularStatus,
    syncMenuToCloud,
    registerStaff,
    toggleStaffStatus,
    deleteUser,
    triggerToast,
    resetDatabase,
    dailyClosings,
    updateCustomerPoints
  } = useApp();

  const [adminTab, setAdminTabState] = useState(() => {
    try {
      const saved = localStorage.getItem('tomsmoothie_admin_active_tab');
      return ['analytics', 'menu', 'members', 'staff', 'logs'].includes(saved) ? saved : 'analytics';
    } catch (e) {
      return 'analytics';
    }
  }); // 'analytics' | 'menu' | 'members' | 'staff' | 'logs'

  const setAdminTab = (tab) => {
    setAdminTabState(tab);
    try {
      localStorage.setItem('tomsmoothie_admin_active_tab', tab);
    } catch (e) { }
  };
  const [hoveredBarIndex, setHoveredBarIndex] = useState(null);

  // Menu form states
  const [isMenuModalOpen, setIsMenuModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null); // null if adding
  const [menuFormName, setMenuFormName] = useState('');
  const [menuFormCategory, setMenuFormCategory] = useState('Smoothie');
  const [menuFormPrice, setMenuFormPrice] = useState(0);
  const [menuFormEmoji, setMenuFormEmoji] = useState('🥤');
  const [isSqlModalOpen, setIsSqlModalOpen] = useState(false);
  const [pointsModalCustomer, setPointsModalCustomer] = useState(null);

  const handleSyncClick = async () => {
    const res = await syncMenuToCloud();
    if (res?.missingTable) {
      setIsSqlModalOpen(true);
    }
  };

  const handleExportMenu = () => {
    const data = JSON.stringify(menuItems);
    navigator.clipboard.writeText(data);
    triggerToast('คัดลอกข้อมูลเมนูและรูปภาพทั้งหมดลงคลิปบอร์ดแล้ว! สามารถนำไปกดวางที่เบราว์เซอร์อื่นได้ทันที', 'success');
  };

  const handleImportMenu = () => {
    const input = prompt('วางโค้ดข้อมูลเมนูที่คัดลอกมาจาก Chrome ที่นี่:');
    if (!input) return;
    try {
      const parsed = JSON.parse(input);
      if (Array.isArray(parsed) && parsed.length > 0) {
        setMenuItems(parsed);
        mockDb.saveMenu(parsed);
        triggerToast(`นำเข้าเมนูสำเร็จ ${parsed.length} รายการ รูปภาพจะตรงกันทันที!`, 'success');
      } else {
        triggerToast('รูปแบบข้อมูลไม่ถูกต้อง', 'danger');
      }
    } catch (e) {
      triggerToast('ข้อมูลไม่ถูกต้อง ไม่สามารถนำเข้าได้', 'danger');
    }
  };

  // Staff form states
  const [isStaffFormOpen, setIsStaffFormOpen] = useState(false);
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffPhone, setStaffPhone] = useState('');

  // Analytics Math (100% real date-filtered revenue from completed orders & daily closings)
  const toLocalDateKey = (dateInput) => {
    if (!dateInput) return '';
    // If already YYYY-MM-DD (e.g. close_date), return directly
    if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
      return dateInput;
    }
    const d = new Date(dateInput);
    if (Number.isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const now = new Date();
  const todayKey = toLocalDateKey(now);

  const [selectedDate, setSelectedDate] = useState(() => toLocalDateKey(new Date()));
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());
  const [isDateFilterOpen, setIsDateFilterOpen] = useState(false);

  const isFilteringPast =
    selectedDate !== todayKey ||
    selectedMonth !== now.getMonth() + 1 ||
    selectedYear !== now.getFullYear();

  const handleSelectDate = (dateStr) => {
    if (!dateStr) return;
    const clampedDate = dateStr > todayKey ? todayKey : dateStr;
    setSelectedDate(clampedDate);
    const [y, m] = clampedDate.split('-').map(Number);
    if (y && m) {
      setSelectedYear(y);
      setSelectedMonth(m);
    }
  };

  const handleResetToToday = () => {
    const t = new Date();
    setSelectedDate(toLocalDateKey(t));
    setSelectedMonth(t.getMonth() + 1);
    setSelectedYear(t.getFullYear());
  };

  const selectedDateObj = new Date(`${selectedDate}T00:00:00`);
  const validSelectedDateObj = Number.isNaN(selectedDateObj.getTime()) ? now : selectedDateObj;
  const selectedMonthPrefix = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;

  // 7-day window ending on selectedDate
  const sevenDaysBeforeSelected = new Date(validSelectedDateObj);
  sevenDaysBeforeSelected.setDate(validSelectedDateObj.getDate() - 6);
  const weekStartKey = toLocalDateKey(sevenDaysBeforeSelected);

  const completedOrders = orders.filter(o => o.order_status === 'Completed');

  const sumRevenueByPredicate = (datePred) => {
    const orderSum = completedOrders
      .filter(o => datePred(toLocalDateKey(o.created_at)))
      .reduce((sum, o) => sum + (Number(o.total_price) || 0), 0);
    const closingSum = (dailyClosings || [])
      .filter(c => datePred(toLocalDateKey(c.close_date || c.created_at)))
      .reduce((sum, c) => sum + (Number(c.total_revenue) || 0), 0);
    return orderSum + closingSum;
  };

  const revenueDaily = sumRevenueByPredicate(k => k === selectedDate);
  const revenueWeekly = sumRevenueByPredicate(k => k >= weekStartKey && k <= selectedDate);
  const revenueMonthly = sumRevenueByPredicate(k => k.startsWith(selectedMonthPrefix));
  const revenueAllTime = sumRevenueByPredicate(() => true);

  // Build available years dropdown from real records + current/previous year (no future years)
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const availableYears = Array.from(
    new Set([
      currentYear,
      currentYear - 1,
      Math.min(selectedYear, currentYear),
      ...completedOrders.map(o => Number(toLocalDateKey(o.created_at).slice(0, 4))).filter(Boolean),
      ...(dailyClosings || []).map(c => Number(toLocalDateKey(c.close_date || c.created_at).slice(0, 4))).filter(Boolean)
    ])
  ).filter(yr => yr <= currentYear).sort((a, b) => b - a);

  const thaiFullMonths = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];

  // Filtered audit log transactions (exclude automatic system/app entries)
  const auditTransactions = (transactions || []).filter(
    tx => tx.staff_id !== 'system' && !(tx.staff_email || '').includes('ระบบอัตโนมัติ')
  );

  // Total & daily free drinks redeemed (matches Scan Audit Trail Log — staff QR redemptions only)
  const walkInRedeemTxs = auditTransactions.filter(
    t => t.transaction_type === 'REDEEM' && !(t.staff_email || '').includes('(แอดมินแก้ไข)')
  );

  const freeDrinksDaily = walkInRedeemTxs.filter(t => toLocalDateKey(t.created_at) === selectedDate).length;
  const freeDrinksRedeemed = walkInRedeemTxs.length;

  // Best selling calculations
  const smoothies = menuItems.filter(item => ['Smoothie', 'Iced', 'Hot'].includes(item.category));
  const toppings = menuItems.filter(item => item.category === 'Topping');

  const sortedSellers = [...smoothies].sort((a, b) => b.total_sold_count - a.total_sold_count);
  const maxSoldVal = sortedSellers.length > 0 ? sortedSellers[0].total_sold_count : 1;

  // Form submit handlers
  const handleOpenMenuModal = (item = null, defaultCategory = 'Smoothie') => {
    if (item) {
      setEditingItem(item);
      setMenuFormName(item.name);
      setMenuFormCategory(item.category);
      setMenuFormPrice(item.base_price);
      setMenuFormEmoji(item.image_url || '🥤');
    } else {
      setEditingItem(null);
      setMenuFormName('');
      setMenuFormCategory(defaultCategory);
      setMenuFormPrice(defaultCategory === 'Topping' ? 10 : 50);
      setMenuFormEmoji('🥤');
    }
    setIsMenuModalOpen(true);
  };

  const handleMenuSubmit = (e) => {
    e.preventDefault();
    if (!menuFormName.trim() || menuFormPrice <= 0) {
      triggerToast('กรุณากรอกชื่อเมนูและราคาที่ถูกต้อง', 'danger');
      return;
    }

    const payload = {
      id: editingItem?.id,
      name: menuFormName,
      category: menuFormCategory,
      base_price: Number(menuFormPrice),
      image_url: menuFormEmoji
    };

    if (editingItem) {
      updateMenuItem(payload);
    } else {
      addMenuItem(payload);
    }
    setIsMenuModalOpen(false);
  };

  const handleStaffSubmit = async (e) => {
    e.preventDefault();
    if (!staffEmail || !staffPassword || !staffName || !staffPhone) {
      triggerToast('กรุณากรอกข้อมูลให้ครบถ้วนทุกช่อง', 'danger');
      return;
    }

    if (staffPassword.length < 6) {
      triggerToast('รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร', 'danger');
      return;
    }

    const res = await registerStaff({
      email: staffEmail,
      password: staffPassword,
      full_name: staffName,
      phone_number: staffPhone
    });

    if (res.success) {
      setIsStaffFormOpen(false);
      setStaffEmail('');
      setStaffPassword('');
      setStaffName('');
      setStaffPhone('');
    }
  };

  return (
    <div className="app-container wide-layout" style={{ minHeight: 'calc(100vh - 40px)', padding: '20px' }}>

      {/* Admin Quick Title Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '2px solid var(--border)',
        paddingBottom: '16px',
        marginBottom: '20px',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div>
          <h2 style={{ color: 'var(--brown)', fontWeight: 800, fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            👑 ระบบจัดการหลังบ้านแอดมิน
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            จัดการเครื่องดื่ม ตรวจสอบยอดขาย คิวออเดอร์ และสิทธิ์พนักงานหน้าร้าน
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs-container" style={{ marginBottom: '24px' }}>
        <button
          className={`tab-btn ${adminTab === 'analytics' ? 'active' : ''}`}
          onClick={() => setAdminTab('analytics')}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
        >
          <BarChart2 size={16} />
          วิเคราะห์และยอดขาย
        </button>
        <button
          className={`tab-btn ${adminTab === 'menu' ? 'active' : ''}`}
          onClick={() => setAdminTab('menu')}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
        >
          <Coffee size={16} />
          จัดการเมนูเครื่องดื่ม
        </button>
        <button
          className={`tab-btn ${adminTab === 'members' ? 'active' : ''}`}
          onClick={() => setAdminTab('members')}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
        >
          <Users size={16} />
          ข้อมูลสมาชิก (ลูกค้า)
        </button>
        <button
          className={`tab-btn ${adminTab === 'staff' ? 'active' : ''}`}
          onClick={() => setAdminTab('staff')}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
        >
          <ShieldCheck size={16} />
          สิทธิ์การใช้งานของพนักงาน
        </button>
        <button
          className={`tab-btn ${adminTab === 'logs' ? 'active' : ''}`}
          onClick={() => setAdminTab('logs')}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
        >
          <FileSpreadsheet size={16} />
          ประวัติการบันทึกแต้ม
        </button>
      </div>

      {/* ================= ADMIN TAB: SALES & ANALYTICS ================= */}
      {adminTab === 'analytics' && (
        <div>
          {/* Revenue metrics row (#25 KPI Counter + Staggered Lift Cards) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 155px), 1fr))', gap: '14px', marginBottom: '24px' }}>
            <div className="card mi-kpi-card" style={{ borderLeft: '4px solid var(--primary)', margin: 0, animationDelay: '0ms' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 600 }}>
                <span>{selectedDate === todayKey ? 'รายได้วันนี้ (วันนี้)' : 'รายได้รายวัน (วันที่เลือก)'}</span>
                <button
                  type="button"
                  onClick={() => setIsDateFilterOpen(true)}
                  title="เลือกดูยอดขายย้อนหลัง (วัน / เดือน / ปี)"
                  aria-label="เลือกดูยอดขายย้อนหลัง"
                  style={{
                    position: 'relative',
                    width: '32px',
                    height: '32px',
                    borderRadius: '10px',
                    border: `1.5px solid ${isFilteringPast ? 'var(--primary)' : 'var(--border)'}`,
                    backgroundColor: isFilteringPast ? 'var(--primary-light)' : 'var(--bg)',
                    color: isFilteringPast ? 'var(--primary)' : 'var(--brown-light)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'transform 150ms cubic-bezier(0.34, 1.56, 0.64, 1), background-color 150ms ease, border-color 150ms ease'
                  }}
                >
                  <Calendar size={15} strokeWidth={2} />
                  {isFilteringPast && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '-3px',
                        right: '-3px',
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--primary)',
                        border: '1.5px solid #fff'
                      }}
                    />
                  )}
                </button>
              </div>
              <p style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--brown)', margin: '4px 0' }}>
                <AnimatedCounter value={Math.round(revenueDaily)} prefix="฿" />
              </p>
              <span style={{ fontSize: '0.7rem', color: 'var(--success)', fontWeight: 600 }}>
                ยอดขายจริงประจำวันที่ {validSelectedDateObj.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
            </div>

            <div className="card mi-kpi-card" style={{ borderLeft: '4px solid var(--warning)', margin: 0, animationDelay: '70ms' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 600 }}>รายได้รอบสัปดาห์ (7 วัน)</span>
              <p style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--brown)', margin: '4px 0' }}>
                <AnimatedCounter value={Math.round(revenueWeekly)} prefix="฿" />
              </p>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                ย้อนหลัง 7 วันถึง {validSelectedDateObj.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })}
              </span>
            </div>

            <div className="card mi-kpi-card" style={{ borderLeft: '4px solid var(--info)', margin: 0, animationDelay: '140ms' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 600 }}>รายได้รายเดือน (Monthly)</span>
              <p style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--brown)', margin: '4px 0' }}>
                <AnimatedCounter value={Math.round(revenueMonthly)} prefix="฿" />
              </p>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                ยอดขายจริงเดือน {thaiFullMonths[selectedMonth - 1]} {selectedYear + 543}
              </span>
            </div>

            <div className="card mi-kpi-card" style={{ borderLeft: '4px solid var(--success)', margin: 0, animationDelay: '210ms' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 600 }}>
                <span>จำนวนแก้วฟรีสะสม</span>
                <Sparkles size={14} color="var(--primary)" />
              </div>
              <p style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--success)', margin: '4px 0' }}>
                <AnimatedCounter value={freeDrinksRedeemed} suffix=" แก้ว" />
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--success)', fontWeight: 700 }}>
                  {selectedDate === todayKey
                    ? `วันนี้ใช้แลก ${freeDrinksDaily} แก้ว`
                    : `วันที่ ${validSelectedDateObj.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })} ใช้แลก ${freeDrinksDaily} แก้ว`}
                </span>
                <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                  แจกฟรีน้ำปั่นครบ 10 แต้มสะสม (สแกนหน้าร้าน)
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '20px' }}>

            {/* Best Sellers Analytics (#32 Leaderboard with Gold #1 Highlight + GPU ScaleX Bars) */}
            <div className="card" style={{ margin: 0 }}>
              <h4 style={{ color: 'var(--brown)', fontWeight: 700, fontSize: '0.95rem', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <TrendingUp size={16} color="var(--primary)" /> 5 อันดับเมนูน้ำปั่นยอดฮิต (จำนวนแก้วที่ขายได้)
              </h4>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {sortedSellers.slice(0, 5).map((item, idx) => {
                  const pct = Math.max(10, Math.floor((item.total_sold_count / maxSoldVal) * 100));
                  const isTop1 = idx === 0;
                  return (
                    <div key={item.id} className={`mi-leaderboard-row ${isTop1 ? 'is-top1' : ''}`}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>
                        <span style={{ color: 'var(--brown)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '22px',
                            height: '22px',
                            borderRadius: '50%',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            fontVariantNumeric: 'tabular-nums',
                            backgroundColor: isTop1 ? '#ffb300' : 'var(--brown-pale)',
                            color: isTop1 ? '#ffffff' : 'var(--brown)'
                          }}>
                            {idx + 1}
                          </span>
                          <span>{item.name.split(' (')[0]}</span>
                          {isTop1 && (
                            <span style={{
                              fontSize: '0.65rem',
                              fontWeight: 700,
                              backgroundColor: '#fff8e1',
                              color: '#e65100',
                              padding: '1px 7px',
                              borderRadius: '999px',
                              border: '1px solid rgba(255, 179, 0, 0.4)'
                            }}>
                              อันดับ 1
                            </span>
                          )}
                        </span>
                        <span style={{ color: isTop1 ? 'var(--primary-hover)' : 'var(--text-muted)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                          <AnimatedCounter value={item.total_sold_count} suffix=" แก้ว" />
                        </span>
                      </div>
                      <div style={{ width: '100%', height: '10px', backgroundColor: 'var(--brown-pale)', borderRadius: '50px', overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%' }}>
                          <div
                            className="mi-progress-fill"
                            style={{
                              width: '100%',
                              background: isTop1
                                ? 'linear-gradient(90deg, #ff782e, #ffb300)'
                                : 'linear-gradient(90deg, var(--primary), #ffa726)',
                              animationDelay: `${idx * 80}ms`
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick business review (#29 Live Status Pulse + Interactive Stat Rows) */}
            <div className="card" style={{ margin: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '8px' }}>
                  <h4 style={{ color: 'var(--brown)', fontWeight: 700, fontSize: '0.95rem', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <BarChart2 size={16} color="var(--primary)" /> สรุปประมวลผลข้อมูลการค้า
                  </h4>
                  <span className="mi-live-badge">
                    <span className="mi-live-dot" />
                    <span>LIVE</span>
                    <span className="mi-eq" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </span>
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.85rem' }}>
                  <div className="mi-stat-row">
                    <span style={{ color: 'var(--text-muted)' }}>เมนูเครื่องดื่มทั้งหมด</span>
                    <span style={{ fontWeight: 700, color: 'var(--brown)' }}>
                      <AnimatedCounter value={smoothies.length} suffix=" รายการ" />
                    </span>
                  </div>
                  <div className="mi-stat-row">
                    <span style={{ color: 'var(--text-muted)' }}>ท็อปปิ้งในระบบ</span>
                    <span style={{ fontWeight: 700, color: 'var(--brown)' }}>
                      <AnimatedCounter value={toppings.length} suffix=" ชนิด" />
                    </span>
                  </div>
                  <div className="mi-stat-row">
                    <span style={{ color: 'var(--text-muted)' }}>ยอดสั่งซื้อรวมทุกสถานะ</span>
                    <span style={{ fontWeight: 700, color: 'var(--brown)' }}>
                      <AnimatedCounter value={orders.length} suffix=" ออเดอร์" />
                    </span>
                  </div>
                  <div className="mi-stat-row" style={{ borderBottom: 'none' }}>
                    <span style={{ color: 'var(--text-muted)' }}>สแกนทำรายการรวม (สะสม/แลก)</span>
                    <span style={{ fontWeight: 700, color: 'var(--brown)' }}>
                      <AnimatedCounter value={auditTransactions.length} suffix=" ครั้ง" />
                    </span>
                  </div>
                </div>
              </div>

              <div style={{
                marginTop: '16px',
                padding: '12px 14px',
                backgroundColor: 'var(--primary-light)',
                borderRadius: '12px',
                color: 'var(--primary-hover)',
                fontSize: '0.78rem',
                lineHeight: 1.55,
                fontWeight: 500
              }}>
                <b>คำแนะนำร้านค้า:</b>{' '}
                {sortedSellers[0] ? `${sortedSellers[0].name.split(' (')[0]}` : 'เมนูน้ำปั่นยอดฮิต'}
                {sortedSellers[1] ? ` และ ${sortedSellers[1].name.split(' (')[0]}` : ''} เป็นเมนูที่สร้างยอดขายได้ดีที่สุด แอดมินสามารถปรับราคาขายและจัดการรายการได้ในแท็บจัดการเมนูเครื่องดื่ม
              </div>
            </div>

          </div>

          {/* Monthly Revenue Chart (#26 Staggered Rising Bar Chart + Spotlight Hover) */}
          {(() => {
            const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
            const monthlyData = thaiMonths.map((label, idx) => {
              const prefix = `${selectedYear}-${String(idx + 1).padStart(2, '0')}`;
              return {
                month: label,
                sales: Math.round(sumRevenueByPredicate(k => k.startsWith(prefix)))
              };
            });
            const rawMax = Math.max(2000, ...monthlyData.map(m => m.sales));
            const chartMax = Math.ceil(rawMax / 1000) * 1000;
            const yTicks = [chartMax, Math.round(chartMax * 0.75), Math.round(chartMax * 0.5), Math.round(chartMax * 0.25), 0];

            return (
              <div className="card" style={{ marginTop: '20px', margin: '20px 0 0 0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '8px' }}>
                  <h4 style={{ color: 'var(--brown)', fontWeight: 700, fontSize: '0.95rem', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <BarChart2 size={16} color="var(--primary)" /> กราฟสรุปยอดขายรายเดือน (ปี {selectedYear + 543} / {selectedYear})
                  </h4>
                  {hoveredBarIndex !== null && monthlyData[hoveredBarIndex] && (
                    <span style={{
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      fontVariantNumeric: 'tabular-nums',
                      backgroundColor: 'var(--primary-light)',
                      color: 'var(--primary-hover)',
                      padding: '4px 12px',
                      borderRadius: '999px'
                    }}>
                      เดือน {monthlyData[hoveredBarIndex].month}: ฿{monthlyData[hoveredBarIndex].sales.toLocaleString('th-TH')}
                    </span>
                  )}
                </div>

                <div style={{
                  display: 'flex',
                  height: '240px',
                  alignItems: 'flex-end',
                  position: 'relative',
                  paddingLeft: '58px',
                  paddingRight: '15px',
                  paddingBottom: '30px',
                  borderBottom: '1px solid var(--border)'
                }}>
                  {/* Grid lines and dynamic Y-axis labels */}
                  <div style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: '30px',
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    pointerEvents: 'none',
                    fontSize: '0.7rem',
                    fontVariantNumeric: 'tabular-nums',
                    color: 'var(--text-muted)'
                  }}>
                    {yTicks.map((tick, i) => (
                      <div
                        key={tick}
                        style={{
                          borderBottom: i < yTicks.length - 1 ? '1px dashed var(--border)' : 'none',
                          width: '100%',
                          paddingBottom: '2px',
                          display: 'flex',
                          justifyContent: 'flex-start'
                        }}
                      >
                        <span>฿{tick.toLocaleString('th-TH')}</span>
                      </div>
                    ))}
                  </div>

                  {/* Bars */}
                  <div style={{ display: 'flex', justifyContent: 'space-around', width: '100%', height: '100%', zIndex: 1, alignItems: 'flex-end' }}>
                    {monthlyData.map((d, index) => {
                      const heightPercent = d.sales > 0 ? Math.max(4, Math.min(100, (d.sales / chartMax) * 100)) : 1.5;
                      const isHovered = hoveredBarIndex === index;
                      const isDimmed = hoveredBarIndex !== null && !isHovered;
                      return (
                        <div key={index} style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          width: '7.5%',
                          height: '100%',
                          justifyContent: 'flex-end',
                          position: 'relative'
                        }}>

                          {/* Rising bar wrapper (#26 GPU scaleY) */}
                          <div
                            className="mi-chart-bar-wrap"
                            style={{
                              height: `${heightPercent}%`,
                              animationDelay: `${index * 60}ms`
                            }}
                          >
                            <div
                              className="mi-chart-bar"
                              onMouseEnter={() => setHoveredBarIndex(index)}
                              onMouseLeave={() => setHoveredBarIndex(null)}
                              onClick={() => {
                                setHoveredBarIndex(isHovered ? null : index);
                                setSelectedMonth(index + 1);
                              }}
                              style={{
                                background: isHovered
                                  ? 'linear-gradient(to top, var(--brown-hover), var(--primary-hover))'
                                  : 'linear-gradient(to top, var(--brown), var(--primary))',
                                opacity: isDimmed ? 0.45 : 1,
                                transform: isHovered ? 'scaleY(1.04) scaleX(1.08)' : 'scale(1)',
                                boxShadow: isHovered ? '0 8px 18px rgba(255, 120, 46, 0.35)' : 'none'
                              }}
                            >
                              {/* Floating Tooltip */}
                              <div style={{
                                position: 'absolute',
                                bottom: '100%',
                                marginBottom: '8px',
                                backgroundColor: 'var(--brown)',
                                color: 'white',
                                padding: '4px 9px',
                                borderRadius: '6px',
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                fontVariantNumeric: 'tabular-nums',
                                whiteSpace: 'nowrap',
                                boxShadow: 'var(--shadow-md)',
                                opacity: isHovered ? 1 : 0,
                                transform: isHovered ? 'translate3d(0, 0, 0) scale(1)' : 'translate3d(0, 6px, 0) scale(0.92)',
                                transition: 'opacity 180ms ease, transform 200ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                                pointerEvents: 'none',
                                zIndex: 10
                              }}>
                                ฿{d.sales.toLocaleString('th-TH')}
                              </div>
                            </div>
                          </div>

                          {/* Month Label */}
                          <span style={{
                            fontSize: '0.75rem',
                            fontWeight: isHovered ? 700 : 600,
                            color: isHovered ? 'var(--primary)' : 'var(--text-muted)',
                            marginTop: '8px',
                            position: 'absolute',
                            bottom: '-22px',
                            transition: 'color 160ms ease'
                          }}>
                            {d.month}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div style={{ marginTop: '24px', fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'right' }}>
                  * คำนวณจากยอดขายจริงของออเดอร์ที่เสร็จสิ้นและยอดปิดกะรายวันในปี {selectedYear + 543} (แตะหรือคลิกแท่งกราฟเพื่อเลือกดูเดือนนั้นได้)
                </div>
              </div>
            );
          })()}

          {/* Recent Shift Closings Table */}
          <div className="card" style={{ marginTop: '20px', margin: '20px 0 0 0' }}>
            <h4 style={{ color: 'var(--brown)', fontWeight: 700, fontSize: '0.95rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Clock size={16} /> แสดงรายงานสรุปยอดขายประจำวันล่าสุด
            </h4>

            {(!dailyClosings || dailyClosings.length === 0) ? (
              <div style={{ textAlign: 'center', padding: '24px 10px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                ยังไม่มีข้อมูลการส่งปิดยอดขายประจำวันในระบบ
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '10px 8px' }}>วันที่</th>
                      <th style={{ padding: '10px 8px' }}>พนักงาน</th>
                      <th style={{ padding: '10px 8px', textAlign: 'center' }}>แก้วที่ขายได้</th>
                      <th style={{ padding: '10px 8px', textAlign: 'center' }}>แลกฟรี</th>
                      <th style={{ padding: '10px 8px', textAlign: 'right' }}>ยอดขายระบบ</th>
                      <th style={{ padding: '10px 8px', textAlign: 'right' }}>ยอดนับจริง</th>
                      <th style={{ padding: '10px 8px' }}>หมายเหตุ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dailyClosings.map((c) => {
                      const rawDate = c.date;
                      let formattedDate = rawDate;
                      try {
                        const parts = rawDate.split('-');
                        if (parts.length === 3) {
                          formattedDate = `${parts[2]}/${parts[1]}/${parts[0]}`;
                        }
                      } catch (e) { }

                      return (
                        <tr key={c.id} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '10px 8px', fontWeight: 600 }}>{formattedDate}</td>
                          <td style={{ padding: '10px 8px' }}>{c.staff_name}</td>
                          <td style={{ padding: '10px 8px', textAlign: 'center' }}>{c.cups_sold}</td>
                          <td style={{ padding: '10px 8px', textAlign: 'center' }}>{c.free_cups_redeemed}</td>
                          <td style={{ padding: '10px 8px', textAlign: 'right', fontWeight: 700, color: 'var(--brown)' }}>
                            ฿{c.total_revenue.toLocaleString('th-TH')}
                          </td>
                          <td style={{ padding: '10px 8px', textAlign: 'right', fontWeight: 700, color: 'var(--primary)' }}>
                            ฿{(c.cash_actual || c.total_revenue).toLocaleString('th-TH')}
                          </td>
                          <td style={{ padding: '10px 8px', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                            {c.notes || '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      )}

      {/* ================= ADMIN TAB: MENU MANAGEMENT CRUD ================= */}
      {adminTab === 'menu' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
            <h4 style={{ color: 'var(--brown)', fontWeight: 700, fontSize: '0.95rem' }}>
              รายการเครื่องดื่ม & ท็อปปิ้งทั้งหมด ในระบบร้านค้า
            </h4>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                onClick={() => handleOpenMenuModal(null, 'Smoothie')}
                className="btn btn-primary"
                style={{ width: 'auto', padding: '8px 16px', fontSize: '0.8rem', borderRadius: '10px' }}
              >
                <Plus size={14} /> เพิ่มเครื่องดื่มใหม่
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '20px' }}>

            {/* 1. SMOOTHIES TABLE */}
            <div className="card" style={{ padding: '16px 20px', margin: 0 }}>
              <h5 style={{ color: 'var(--brown)', fontSize: '0.9rem', fontWeight: 'bold', marginBottom: '12px' }}>
                🥤 รายการเครื่องดื่มทั้งหมด (ร้อน / เย็น / ปั่น)
              </h5>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '8px 4px' }}>รูปภาพ</th>
                      <th style={{ padding: '8px' }}>ชื่อรายการ</th>
                      <th style={{ padding: '8px', textAlign: 'center' }}>ประเภท</th>
                      <th style={{ padding: '8px' }}>ราคาตั้งต้น</th>
                      <th style={{ padding: '8px' }}>ยอดขายรวม</th>
                      <th style={{ padding: '8px' }} title="ประมวลผลอัตโนมัติจาก 5 อันดับยอดสั่งซื้อสูงสุด">ความนิยม (อัตโนมัติ)</th>
                      <th style={{ padding: '8px', textAlign: 'right' }}>เครื่องมือ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {smoothies.map(item => (
                      <tr key={item.id} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '8px 4px' }}>
                          <ItemImage src={item.image_url} alt={item.name} size={42} borderRadius={8} />
                        </td>
                        <td style={{ padding: '8px', fontWeight: 'bold', color: 'var(--brown)' }}>{item.name}</td>
                        <td style={{ padding: '8px', textAlign: 'center' }}>
                          <span style={{
                            backgroundColor: 'var(--brown-pale)',
                            color: 'var(--brown)',
                            padding: '2px 8px',
                            borderRadius: '4px',
                            fontSize: '0.72rem',
                            fontWeight: 'bold'
                          }}>
                            {item.category === 'Smoothie' && '🥤 ปั่น'}
                            {item.category === 'Iced' && '🍹 เย็น'}
                            {item.category === 'Hot' && '☕ ร้อน'}
                          </span>
                        </td>
                        <td style={{ padding: '8px' }}>฿{item.base_price}</td>
                        <td style={{ padding: '8px' }}>{item.total_sold_count} แก้ว</td>
                        <td style={{ padding: '8px' }}>
                          {item.is_popular ? (
                            <span className="badge badge-pending" style={{ fontSize: '0.65rem', padding: '2px 8px' }}>ยอดฮิต 🔥</span>
                          ) : '-'}
                        </td>
                        <td style={{ padding: '8px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                            <button
                              onClick={() => handleOpenMenuModal(item)}
                              style={{ border: 'none', background: 'none', color: 'var(--brown-light)', cursor: 'pointer' }}
                              title="แก้ไข"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              onClick={() => {
                                if (confirm(`ยืนยันการลบเมนู ${item.name}?`)) {
                                  deleteMenuItem(item.id);
                                }
                              }}
                              style={{ border: 'none', background: 'none', color: 'var(--danger)', cursor: 'pointer' }}
                              title="ลบ"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 2. TOPPINGS TABLE */}
            <div className="card" style={{ padding: '16px 20px', margin: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '8px', flexWrap: 'wrap' }}>
                <h5 style={{ color: 'var(--brown)', fontSize: '0.9rem', fontWeight: 'bold', margin: 0 }}>
                  🍒 รายการท็อปปิ้งเพิ่มเติม (Toppings)
                </h5>
                <button
                  type="button"
                  onClick={() => handleOpenMenuModal(null, 'Topping')}
                  className="btn btn-primary"
                  style={{ width: 'auto', padding: '6px 14px', fontSize: '0.78rem', borderRadius: '10px' }}
                >
                  <Plus size={14} /> เพิ่มท็อปปิ้งใหม่
                </button>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '8px' }}>ชื่อท็อปปิ้ง</th>
                      <th style={{ padding: '8px' }}>ราคาเพิ่มเติม</th>
                      <th style={{ padding: '8px', textAlign: 'right' }}>เครื่องมือ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {toppings.map(item => (
                      <tr key={item.id} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '8px', fontWeight: 'bold', color: 'var(--brown)' }}>{item.name}</td>
                        <td style={{ padding: '8px' }}>+฿{item.base_price}</td>
                        <td style={{ padding: '8px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                            <button
                              onClick={() => handleOpenMenuModal(item)}
                              style={{ border: 'none', background: 'none', color: 'var(--brown-light)', cursor: 'pointer' }}
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              onClick={() => {
                                if (confirm(`ยืนยันลบท็อปปิ้ง ${item.name}?`)) {
                                  deleteMenuItem(item.id);
                                }
                              }}
                              style={{ border: 'none', background: 'none', color: 'var(--danger)', cursor: 'pointer' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ================= ADMIN TAB: STAFF MANAGEMENT ================= */}
      {adminTab === 'staff' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '20px' }}>

          {/* Add Staff form */}
          <div className="card" style={{ margin: 0, height: 'fit-content' }}>
            <h4 style={{ color: 'var(--brown)', fontWeight: 700, fontSize: '0.95rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <UserPlus size={16} /> ลงทะเบียนพนักงานร้านคนใหม่
            </h4>

            <form onSubmit={handleStaffSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label>ชื่อพนักงาน</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="เช่น สมศักดิ์ จัดเต็ม"
                  value={staffName}
                  onChange={e => setStaffName(e.target.value)}
                  onInvalid={(e) => e.target.setCustomValidity('กรุณากรอกชื่อ-นามสกุล')}
                  onInput={(e) => e.target.setCustomValidity('')}
                  maxLength={80}
                  required
                />
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label>อีเมลใช้งาน (ใช้เข้าสู่ระบบ Staff Portal)</label>
                <input
                  type="email"
                  className="form-input"
                  placeholder="staffname@tomsmoothie.com"
                  value={staffEmail}
                  onChange={e => setStaffEmail(e.target.value.replace(/[^\x20-\x7E]/g, ''))}
                  onInvalid={(e) => {
                    if (e.target.validity.valueMissing) {
                      e.target.setCustomValidity('กรุณากรอกอีเมล');
                    } else if (e.target.validity.typeMismatch) {
                      e.target.setCustomValidity('รูปแบบอีเมลไม่ถูกต้อง ตัวอย่าง: example@gmail.com');
                    } else {
                      e.target.setCustomValidity('กรุณากรอกอีเมลให้ถูกต้อง');
                    }
                  }}
                  onInput={(e) => e.target.setCustomValidity('')}
                  maxLength={100}
                  required
                />
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label>รหัสผ่านเริ่มต้น</label>
                <input
                  type="password"
                  className="form-input"
                  placeholder="กำหนดรหัสผ่าน (อย่างน้อย 6 ตัวอักษร)"
                  value={staffPassword}
                  onChange={e => setStaffPassword(e.target.value)}
                  onInvalid={(e) => e.target.setCustomValidity('กรุณากรอกรหัสผ่านอย่างน้อย 6 ตัวอักษร')}
                  onInput={(e) => e.target.setCustomValidity('')}
                  minLength={6}
                  maxLength={64}
                  required
                />
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label>เบอร์โทรศัพท์ติดต่อ</label>
                <input
                  type="tel"
                  className="form-input"
                  placeholder="เช่น 0891234567"
                  value={staffPhone}
                  onChange={e => setStaffPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                  onInvalid={(e) => e.target.setCustomValidity('กรุณากรอกเบอร์โทรศัพท์เป็นตัวเลข 11 หลัก')}
                  onInput={(e) => e.target.setCustomValidity('')}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={11}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary">
                ยืนยันลงทะเบียนพนักงาน
              </button>
            </form>
          </div>

          {/* Staff members table */}
          <div className="card" style={{ margin: 0 }}>
            <h4 style={{ color: 'var(--brown)', fontWeight: 700, fontSize: '0.95rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <ShieldCheck size={16} /> รายชื่อและสิทธิ์พนักงานหน้าร้าน
            </h4>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border)', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '8px' }}>ชื่อพนักงาน</th>
                    <th style={{ padding: '8px' }}>อีเมลล็อกอิน</th>
                    <th style={{ padding: '8px' }}>สถานะสิทธิ์</th>
                    <th style={{ padding: '8px', textAlign: 'center' }}>ลบบัญชี</th>
                  </tr>
                </thead>
                <tbody>
                  {users.filter(u => u.role === 'STAFF').map(staff => (
                    <tr key={staff.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '8px', fontWeight: 'bold', color: 'var(--brown)' }}>{staff.full_name}</td>
                      <td style={{ padding: '8px' }}>{staff.email}</td>
                      <td style={{ padding: '8px' }}>
                        <span style={{
                          backgroundColor: staff.is_active ? 'var(--success-light)' : 'var(--danger-light)',
                          color: staff.is_active ? 'var(--success)' : 'var(--danger)',
                          padding: '2px 8px',
                          borderRadius: '12px',
                          fontSize: '0.65rem',
                          fontWeight: 'bold'
                        }}>
                          {staff.is_active ? 'ปกติ' : 'ถูกระงับสิทธิ์'}
                        </span>
                      </td>
                      <td style={{ padding: '8px', textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`คุณแน่ใจหรือไม่ว่าต้องการลบบัญชีพนักงาน "${staff.full_name}" ถาวร?\n(ข้อมูลบัญชีพนักงานจะถูกลบออกจากระบบและ Supabase ทันที)`)) {
                              deleteUser(staff.id);
                            }
                          }}
                          style={{
                            border: 'none',
                            background: 'none',
                            color: 'var(--danger)',
                            cursor: 'pointer',
                            padding: '6px',
                            borderRadius: '6px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'var(--transition)'
                          }}
                          title={`ลบบัญชีพนักงาน ${staff.full_name}`}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--danger-light)'}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* ================= ADMIN TAB: MEMBERS MANAGEMENT ================= */}
      {adminTab === 'members' && (
        <div style={{ animation: 'pop-in 0.3s ease' }}>
          <div className="card" style={{ margin: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h4 style={{ color: 'var(--brown)', fontWeight: 700, fontSize: '1.1rem', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  👥 จัดการรายชื่อลูกค้าสมาชิกทั้งหมด ({users.filter(u => u.role === 'CUSTOMER').length} คน)
                </h4>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '2px' }}>
                  ตรวจสอบข้อมูลสมาชิกทั้งหมด ปรับแต่งแต้มสะสม หรือระงับสิทธิ์การใช้งานชั่วคราว
                </p>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)', backgroundColor: 'var(--bg)' }}>
                    <th style={{ padding: '12px 10px' }}>ชื่อ-นามสกุล</th>

                    <th style={{ padding: '12px 10px' }}>ข้อมูลติดต่อ</th>
                    <th style={{ padding: '12px 10px', textAlign: 'center' }}>แต้มสะสม</th>
                    <th style={{ padding: '12px 10px', textAlign: 'center' }}>สถานะใช้งาน</th>
                    <th style={{ padding: '12px 10px', textAlign: 'center' }}>การจัดการสมาชิก</th>
                  </tr>
                </thead>
                <tbody>
                  {users.filter(u => u.role === 'CUSTOMER').length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                        ไม่มีข้อมูลสมาชิกลูกค้าในระบบขณะนี้
                      </td>
                    </tr>
                  ) : (
                    users.filter(u => u.role === 'CUSTOMER').map(cust => (
                      <tr key={cust.id} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '12px 10px', fontWeight: 'bold', color: 'var(--brown)' }}>
                          {cust.full_name}
                        </td>

                        <td style={{ padding: '12px 10px', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                          <div>✉️ {cust.email}</div>
                          <div>📞 {cust.phone || cust.phone_number || '-'}</div>
                        </td>
                        <td style={{ padding: '12px 10px', textAlign: 'center', fontWeight: 'bold', fontSize: '1rem', color: 'var(--primary)' }}>
                          {cust.current_points} แต้ม
                        </td>
                        <td style={{ padding: '12px 10px', textAlign: 'center' }}>
                          <span style={{
                            backgroundColor: cust.is_active ? 'var(--success-light)' : 'var(--danger-light)',
                            color: cust.is_active ? 'var(--success)' : 'var(--danger)',
                            padding: '4px 10px',
                            borderRadius: '12px',
                            fontSize: '0.72rem',
                            fontWeight: 'bold'
                          }}>
                            {cust.is_active ? 'ปกติ (Active)' : 'ถูกบล็อก (Blocked)'}
                          </span>
                        </td>
                        <td style={{ padding: '12px 10px' }}>
                          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                            <button
                              type="button"
                              onClick={() => setPointsModalCustomer(cust)}
                              className="btn btn-outline"
                              style={{ width: 'auto', padding: '6px 12px', fontSize: '0.75rem', borderRadius: '6px' }}
                            >
                              ⭐ ปรับแต้ม
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`คุณแน่ใจหรือไม่ว่าต้องการลบบัญชีสมาชิกคุณ "${cust.full_name}" ถาวร?\n(ข้อมูลบัญชีจะถูกลบออกจากระบบและไม่สามารถกู้คืนได้)`)) {
                                  deleteUser(cust.id);
                                }
                              }}
                              className="btn btn-outline"
                              style={{
                                width: 'auto',
                                padding: '6px 12px',
                                fontSize: '0.75rem',
                                borderRadius: '6px',
                                color: 'var(--danger)',
                                borderColor: 'var(--danger)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                              title="ลบบัญชีสมาชิกถาวร"
                            >
                              <Trash2 size={13} /> ลบบัญชี
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= ADMIN TAB: AUDIT LOGS ================= */}
      {adminTab === 'logs' && (
        <div className="card" style={{ margin: 0 }}>
          <h4 style={{ color: 'var(--brown)', fontWeight: 700, fontSize: '0.95rem', marginBottom: '4px' }}>
            Scan Audit Trail Log (บันทึกประวัติการสะสมแต้ม)
          </h4>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: '16px' }}>
            รายละเอียดสแกนบัตรสมาชิกสะสมคะแนน และแลกเครื่องดื่มของลูกค้าหน้าร้าน
          </p>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '10px 8px' }}>วัน-เวลาทำรายการ</th>
                  <th style={{ padding: '10px 8px' }}>ชื่อลูกค้า</th>
                  <th style={{ padding: '10px 8px' }}>การทำรายการ</th>
                  <th style={{ padding: '10px 8px' }}>การเปลี่ยนแปลงแต้ม</th>
                  <th style={{ padding: '10px 8px' }}>บันทึกโดย (พนักงาน)</th>
                </tr>
              </thead>
              <tbody>
                {auditTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>
                      ไม่มีบันทึกข้อมูลประวัติการสแกนในระบบ
                    </td>
                  </tr>
                ) : (
                  auditTransactions.map(tx => {
                    const isEarn = tx.transaction_type === 'EARN';
                    return (
                      <tr key={tx.id} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '10px 8px' }}>
                          {new Date(tx.created_at).toLocaleDateString('th-TH', { year: '2-digit', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} น.
                        </td>
                        <td style={{ padding: '10px 8px', fontWeight: 'bold', color: 'var(--brown)' }}>
                          {tx.customer_name}
                        </td>
                        <td style={{ padding: '10px 8px' }}>
                          <span style={{
                            backgroundColor: isEarn ? 'var(--info-light)' : 'var(--success-light)',
                            color: isEarn ? 'var(--info)' : 'var(--success)',
                            padding: '2px 8px',
                            borderRadius: '12px',
                            fontWeight: 'bold',
                            fontSize: '0.7rem'
                          }}>
                            {isEarn ? 'สะสมแต้ม (EARN)' : 'แลกน้ำปั่นฟรี (REDEEM)'}
                          </span>
                        </td>
                        <td style={{ padding: '10px 8px', fontWeight: 700, color: isEarn ? 'var(--info)' : 'var(--danger)' }}>
                          {isEarn ? `+${tx.points_change}` : tx.points_change} แต้ม
                        </td>
                        <td style={{ padding: '10px 8px', color: 'var(--text-muted)' }}>
                          {tx.staff_email}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= ADD/EDIT MENU MODAL DIALOG ================= */}
      {isMenuModalOpen && (
        <div className="modal-overlay" onClick={() => setIsMenuModalOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <h3 style={{ color: 'var(--brown)', fontWeight: 800, fontSize: '1.2rem', marginBottom: '16px' }}>
              {editingItem ? 'แก้ไขรายการสินค้า' : 'เพิ่มรายการใหม่'}
            </h3>

            <form onSubmit={handleMenuSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>

              <div className="form-group" style={{ margin: 0 }}>
                <label>หมวดหมู่</label>
                <select
                  className="form-input"
                  value={menuFormCategory}
                  onChange={e => setMenuFormCategory(e.target.value)}
                  style={{ appearance: 'auto' }}
                >
                  <option value="Smoothie">🥤 เครื่องดื่มปั่น (Smoothie)</option>
                  <option value="Iced">🍹 เครื่องดื่มเย็น (Iced)</option>
                  <option value="Hot">☕ เครื่องดื่มร้อน (Hot)</option>
                  <option value="Topping">🍒 ท็อปปิ้ง (Topping)</option>
                </select>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label>ชื่อเมนูภาษาไทย / ภาษาอังกฤษ</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="เช่น ส้มปั่นสด (Orange Smoothie)"
                  value={menuFormName}
                  onChange={e => setMenuFormName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label>ราคาตั้งต้น (THB)</label>
                <input
                  type="number"
                  className="form-input"
                  placeholder="ราคาเครื่องดื่ม"
                  value={menuFormPrice}
                  onChange={e => setMenuFormPrice(e.target.value)}
                  required
                />
              </div>

              {['Smoothie', 'Iced', 'Hot'].includes(menuFormCategory) && (
                <>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <span style={{ fontWeight: 600 }}>รูปภาพเมนู (Image URL / ไฟล์รูปภาพ)</span>
                    </label>

                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                        <ItemImage src={menuFormEmoji} alt="พรีวิว" size={56} borderRadius={10} />
                        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>พรีวิว</span>
                      </div>

                      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="เช่น /menu/strawberry.jpg หรือ https://... หรือ 🍓"
                          value={menuFormEmoji}
                          onChange={e => setMenuFormEmoji(e.target.value)}
                          style={{ fontSize: '0.82rem' }}
                        />
                        <label style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          cursor: 'pointer',
                          fontSize: '0.75rem',
                          color: 'var(--primary)',
                          fontWeight: 700,
                          backgroundColor: 'var(--primary-light, #fff2ea)',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          width: 'fit-content',
                          border: '1px dashed var(--primary)'
                        }}>
                          <Upload size={13} />
                          <span>เลือกไฟล์รูปภาพจากเครื่อง</span>
                          <input
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onload = (loadEvt) => {
                                  if (loadEvt.target?.result) {
                                    setMenuFormEmoji(loadEvt.target.result);
                                  }
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', marginTop: '6px' }}>
                      💡 สามารถวางรูปในโฟลเดอร์ <code>public/menu/</code> แล้วใส่เป็น <code>/menu/ชื่อรูป.jpg</code> หรือกดเลือกไฟล์รูปเพื่ออัปโหลดตรงนี้ได้เลย
                    </span>
                  </div>
                </>
              )}

              <button type="submit" className="btn btn-primary" style={{ marginTop: '10px' }}>
                <Check size={16} /> ยืนยันบันทึกข้อมูล
              </button>

              <button
                type="button"
                onClick={() => setIsMenuModalOpen(false)}
                className="btn btn-outline"
              >
                ยกเลิก
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Setup Supabase Menu Table */}
      {isSqlModalOpen && (
        <div className="modal-overlay" style={{ display: 'flex', zIndex: 9999 }}>
          <div className="modal-content" style={{ maxWidth: '580px', width: '90%', padding: '24px', borderRadius: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, color: 'var(--brown)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CloudUpload size={20} color="var(--primary)" /> ต้องเปิดตารางเมนูใน Supabase ก่อน
              </h3>
              <button onClick={() => setIsSqlModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5, margin: '0 0 16px' }}>
              ในฐานข้อมูล Supabase ปัจจุบันยังไม่มีตาราง <code>tomsmoothie_menu_items</code> ทำให้รูปภาพที่คุณอัปโหลดไว้ใน Chrome ยังส่งไปให้เครื่องอื่นไม่ได้ 
              <br/><br/>
              <b>วิธีเปิดใช้งาน (ใช้เวลา 1 นาที):</b>
              <br/>1. กดปุ่ม <b>"คัดลอกคำสั่ง SQL"</b> ด้านล่าง
              <br/>2. กดปุ่ม <b>"เปิด Supabase SQL Editor"</b> นำโค้ดไปวาง และกด <b>Run</b>
              <br/>3. กลับมากดปุ่ม <b>"ซิงค์เมนูขึ้น Supabase"</b> อีกครั้ง ทุกเครื่องจะเห็นรูปภาพตรงกันทันที!
            </p>

            <div style={{ display: 'flex', gap: '10px', marginTop: '16px', flexWrap: 'wrap' }}>
              <button
                onClick={() => {
                  const sql = `CREATE TABLE IF NOT EXISTS public.tomsmoothie_menu_items (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  category VARCHAR(30) NOT NULL,
  base_price NUMERIC(10,2) NOT NULL DEFAULT 0,
  image_url TEXT,
  is_popular BOOLEAN NOT NULL DEFAULT FALSE,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  total_sold_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER PUBLICATION supabase_realtime ADD TABLE tomsmoothie_menu_items;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'tomsmoothie_menu_items' AND policyname = 'Public Access Menu Items') THEN
    CREATE POLICY "Public Access Menu Items" ON tomsmoothie_menu_items FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;`;
                  navigator.clipboard.writeText(sql);
                  triggerToast('คัดลอกคำสั่ง SQL เรียบร้อยแล้ว!', 'success');
                }}
                className="btn btn-primary"
                style={{ flex: 1, padding: '10px' }}
              >
                <Copy size={16} /> คัดลอกคำสั่ง SQL
              </button>

              <button
                onClick={() => {
                  const match = (import.meta.env.VITE_SUPABASE_URL || '').match(/^https?:\/\/([^.]+)\.supabase\.co/);
                  const url = match
                    ? `https://supabase.com/dashboard/project/${match[1]}/sql/new`
                    : 'https://supabase.com/dashboard';
                  window.open(url, '_blank');
                }}
                className="btn btn-secondary"
                style={{ flex: 1, padding: '10px' }}
              >
                <ExternalLink size={16} /> เปิด Supabase SQL Editor
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Points Adjust Modal (rak-ui-microinteractions) */}
      {pointsModalCustomer && (
        <PointsAdjustModal
          customer={pointsModalCustomer}
          onClose={() => setPointsModalCustomer(null)}
          onSave={updateCustomerPoints}
        />
      )}

      {/* Historical Date / Month / Year Filter Modal (triggered by Calendar icon) */}
      {isDateFilterOpen && (
        <div
          className="mi-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="date-filter-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsDateFilterOpen(false);
          }}
        >
          <div className="mi-modal-card" style={{ maxWidth: '400px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  backgroundColor: 'var(--primary-light)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Calendar size={20} strokeWidth={2} />
                </div>
                <div>
                  <h3 id="date-filter-modal-title" style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--brown)' }}>
                    เลือกดูยอดขายย้อนหลัง
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    ยอดสะสมทั้งหมด: <strong style={{ color: 'var(--primary-hover)' }}>฿{Math.round(revenueAllTime).toLocaleString('th-TH')}</strong>
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="mi-close-btn"
                onClick={() => setIsDateFilterOpen(false)}
                aria-label="ปิดหน้าต่าง"
              >
                <X size={18} strokeWidth={2} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--brown)' }}>เลือกวันที่ (รายวัน & รอบ 7 วัน)</label>
                <input
                  type="date"
                  className="form-input"
                  value={selectedDate}
                  max={todayKey}
                  onChange={(e) => handleSelectDate(e.target.value)}
                  style={{ minHeight: '44px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--brown)' }}>เลือกเดือน</label>
                  <select
                    className="form-input"
                    value={selectedMonth}
                    onChange={(e) => {
                      const m = Number(e.target.value);
                      if (selectedYear === currentYear && m > currentMonth) return;
                      setSelectedMonth(m);
                    }}
                    style={{ minHeight: '44px', appearance: 'auto' }}
                  >
                    {thaiFullMonths.map((name, idx) => {
                      const isFutureMonth = selectedYear === currentYear && idx + 1 > currentMonth;
                      return (
                        <option key={name} value={idx + 1} disabled={isFutureMonth}>
                          {name}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--brown)' }}>เลือกปี</label>
                  <select
                    className="form-input"
                    value={selectedYear}
                    onChange={(e) => {
                      const yr = Number(e.target.value);
                      setSelectedYear(yr);
                      if (yr === currentYear && selectedMonth > currentMonth) {
                        setSelectedMonth(currentMonth);
                      }
                    }}
                    style={{ minHeight: '44px', appearance: 'auto' }}
                  >
                    {availableYears.map((yr) => (
                      <option key={yr} value={yr}>{yr + 543} ({yr})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => {
                    handleResetToToday();
                    setIsDateFilterOpen(false);
                  }}
                  className="mi-chip-btn"
                  style={{ flex: 1, minHeight: '46px', borderRadius: '14px' }}
                >
                  กลับไปวันนี้
                </button>
                <button
                  type="button"
                  onClick={() => setIsDateFilterOpen(false)}
                  className="mi-save-btn"
                  style={{ flex: 1, minHeight: '46px' }}
                >
                  ดูยอดขายช่วงนี้
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

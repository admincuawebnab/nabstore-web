/* NAB STORE - Layma earn Bxu + return URL /xacthuc/<code> */
(() => {
  const startBtn = document.getElementById("layma-start-btn");
  const checkBtn = document.getElementById("layma-check-btn");
  const message = document.getElementById("layma-message");
  const openLink = document.getElementById("layma-open-link");
  const SID_KEY = "nabstore_layma_sid";
  if (!startBtn || !checkBtn || !message || !openLink) return;
  let busy = false;

  function showMessage(text, type = "") {
    message.textContent = text || "";
    message.className = "thong-bao" + (type ? " " + type : "");
  }
  function setBusy(value) {
    busy = value;
    startBtn.disabled = value;
    checkBtn.disabled = value;
    startBtn.style.opacity = checkBtn.style.opacity = value ? "0.65" : "1";
  }
  function readReturnCode() {
    const match = window.location.pathname.match(/^\/xacthuc\/([^/]+)\/?$/);
    if (!match) return "";
    try { return decodeURIComponent(match[1]); } catch (_) { return match[1]; }
  }
  function currentSid() {
    const pathCode = readReturnCode();
    const url = new URL(window.location.href);
    const querySid = url.searchParams.get("sid");
    const sid = pathCode || querySid || sessionStorage.getItem(SID_KEY) || "";
    if (sid) sessionStorage.setItem(SID_KEY, sid);
    if (querySid || url.searchParams.has("layma")) {
      url.searchParams.delete("sid"); url.searchParams.delete("layma");
      history.replaceState({}, "", url.pathname + url.search + url.hash);
    }
    return sid;
  }
  async function startTask() {
    if (busy) return;
    setBusy(true); openLink.style.display = "none";
    showMessage("Đang tạo link Layma...", "info");
    try {
      const data = await goiApi("/api/bxu/layma/start", { method: "POST", body: {} });
      if (!data?.success || !data.link || !data.session_id) throw new Error(data?.error || "Không tạo được link Layma.");
      sessionStorage.setItem(SID_KEY, data.session_id);
      openLink.href = data.link; openLink.style.display = "inline-block";
      showMessage("Đã tạo link. Mở nhiệm vụ, hoàn thành rồi quay lại NAB STORE. Phiên sẽ được kiểm tra theo mã xác thực.", "info");
    } catch (err) { showMessage(err?.message || "Có lỗi khi tạo link Layma.", "error"); }
    finally { setBusy(false); }
  }
  async function checkStatus(silent = false) {
    if (busy) return;
    const sid = currentSid();
    if (!sid) { if (!silent) showMessage("Chưa có phiên nhiệm vụ. Bấm TẠO LINK NHIỆM VỤ trước.", "error"); return; }
    setBusy(true);
    if (!silent) showMessage("Đang kiểm tra trạng thái nhiệm vụ...", "info");
    try {
      const data = await goiApi("/api/bxu/layma/status?sid=" + encodeURIComponent(sid));
      if (data.credited || data.status === "completed") {
        showMessage("✅ Đã xác minh và cộng " + Number(data.reward_bxu || 500).toLocaleString("vi-VN") + " Bxu.", "success");
        sessionStorage.removeItem(SID_KEY);
      } else {
        showMessage("⏳ Đã nhận mã quay về /xacthuc, nhưng Layma API hiện chưa cung cấp bằng chứng hoàn thành. Bxu sẽ chỉ được cộng sau khi lượt hoàn thành được xác minh.", "info");
      }
    } catch (err) { showMessage(err?.message || "Không kiểm tra được trạng thái Layma.", "error"); }
    finally { setBusy(false); }
  }
  startBtn.addEventListener("click", startTask);
  checkBtn.addEventListener("click", () => checkStatus(false));
  openLink.addEventListener("click", () => showMessage("Đang mở nhiệm vụ Layma. Quay lại website sau khi hoàn thành.", "info"));
  const app = document.getElementById("man-hinh-chinh");
  if (app) {
    const observer = new MutationObserver(() => { if (app.style.display !== "none" && currentSid()) checkStatus(true); });
    observer.observe(app, { attributes: true, attributeFilter: ["style"] });
  }
  if (readReturnCode()) {
    showMessage("Đã nhận đường dẫn xác thực. Đăng nhập NAB STORE để kiểm tra phiên và trạng thái thưởng.", "info");
  }
  if (currentSid() && app && app.style.display !== "none") checkStatus(true);
})();

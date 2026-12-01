// 艺界星途 CRM 全功能演示数据与本机预览脚本（仅本地开发与 UI 审查使用，不进入 dist）
// 运行：node scripts/demo-seed.mjs   默认端口 DEMO_PORT=4190
import http from "node:http";
import { pathToFileURL } from "node:url";
import { fixture } from "../tests/support.mjs";
import { schoolFixture } from "../tests/fixtures-school.mjs";
import { newPassword } from "../src/server/crypto.js";
import { bytes, b64, sha } from "../src/server/core.js";
import { blankV2 } from "../src/server/plan-v2-convert.js";

function bjDay(offset = 0) {
  const now = new Date(Date.now() + 8 * 3600000 + offset * 86400000);
  return now.toISOString().slice(0, 10);
}

async function setPassword(f, tenantId, userId, plain) {
  const pw = await newPassword(f.env, plain);
  const cols = Object.keys(pw);
  f.db.raw
    .prepare("UPDATE users SET " + cols.map((c) => c + "=?").join(",") + ", must_change=0 WHERE tenant_id=? AND id=?")
    .run(...cols.map((c) => pw[c]), tenantId, userId);
}

export async function seedDemoAcademy(f, origin = "http://localhost:4190") {
  f.env.TURNSTILE_MODE = "off";
  f.env.TENANT_HOST = new URL(origin).hostname;
  f.env.CONSOLE_HOST = "127.0.0.1";

  const s = await schoolFixture(f, "xingtu");
  f.db.raw.prepare("UPDATE tenants SET name=?, type=?, city=? WHERE id=?").run("星途音乐美术学院", "综合艺术", "杭州", s.t.id);
  f.db.raw
    .prepare("UPDATE tenant_branding SET display_name=?, theme_color=? WHERE tenant_id=?")
    .run("星途音乐美术学院", "#2E5A88", s.t.id);
  f.db.raw.prepare("UPDATE users SET name=? WHERE tenant_id=? AND id=?").run("周婉莹（校长）", s.t.id, s.user.id);

  async function call(path, method = "GET", data, token = s.token) {
    const res = await f.request(origin + "/" + s.t.slug + "/api/" + path, {
      method,
      headers: {
        Origin: origin,
        Cookie: "channel_session=" + token,
        "Content-Type": "application/json",
      },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
    const text = await res.text();
    let body = {};
    try {
      body = JSON.parse(text);
    } catch {
      body = { raw: text };
    }
    if (res.status >= 300) throw Error(`${method} ${path} -> ${res.status}: ${text}`);
    return body;
  }

  async function tokenFor(userId) {
    const token = b64(bytes(32));
    const u = f.db.raw.prepare("SELECT * FROM users WHERE tenant_id=? AND id=?").get(s.t.id, userId);
    await s.r.createSession(await sha(token), u, { ip: "demo", ua: "demo" });
    return token;
  }

  // 1. 平台开通学科 + AI 模型桩
  {
    const ch = {
      "cf-access-jwt-assertion": f.access,
      cookie: f.adminCookie,
      Origin: "http://127.0.0.1:" + (new URL(origin).port || 80),
      "Content-Type": "application/json",
    };
    const cur = await (await f.request("http://127.0.0.1:" + (new URL(origin).port || 80) + "/api/ops/tenants/" + s.t.id, { headers: ch })).json();
    await f.request("http://127.0.0.1:" + (new URL(origin).port || 80) + "/api/ops/tenants", {
      method: "PUT",
      headers: ch,
      body: JSON.stringify({
        id: s.t.id,
        version: cur.version,
        subjects: ["music_interest", "music_exam", "art_interest", "art_exam"],
      }),
    });
  }
  await call("settings", "PUT", { key: "teacher_self_checkin", value: true });
  await call("settings", "PUT", { key: "student_view_balance", value: true });
  await call("settings", "PUT", { key: "student_view_payments", value: true });

  // 2. 学科、老师、教室、课程类别与课程
  for (const subj of ["music_interest", "music_exam", "art_interest"]) {
    await call("settings/subjects", "POST", { key: subj }).catch(() => {});
  }
  const teachers = [];
  for (const t of [
    { name: "张明远", phone: "13700001111", specialty: "钢琴 / 即兴伴奏" },
    { name: "李舒涵", phone: "13700002222", specialty: "少儿声乐 / 合唱指挥" },
    { name: "陈思远", phone: "13700003333", specialty: "素描色彩 / 央美艺考冲刺" },
  ]) {
    teachers.push(await call("data/teachers", "POST", t));
  }

  const academicAcc = await call("accounts", "POST", { name: "林教务", phone: "13911113333", roles: ["academic"] });
  await setPassword(f, s.t.id, academicAcc.id, "AcademicDemo9");
  const financeAcc = await call("accounts", "POST", { name: "吴财务", phone: "13911114444", roles: ["finance"] });
  await setPassword(f, s.t.id, financeAcc.id, "FinanceDemo9");
  const teacherAcc = await call("accounts", "POST", {
    name: "张明远",
    phone: "13700001111",
    roles: ["teacher"],
    teacher_id: teachers[0].id,
  });
  await setPassword(f, s.t.id, teacherAcc.id, "TeacherDemo9");

  const rooms = [];
  for (const rm of [
    { name: "201 肖邦琴房", capacity: 6 },
    { name: "202 莫扎特合唱室", capacity: 8 },
    { name: "305 阳光大画室", capacity: 12 },
    { name: "102 视唱教室", capacity: 6 },
  ]) {
    rooms.push(await call("data/locations", "POST", rm));
  }

  const catPiano = (await call("data/course_categories", "POST", { name: "钢琴", color: "#5B8DB8" })).id;
  const catVocal = (await call("data/course_categories", "POST", { name: "声乐", color: "#B7768C" })).id;
  const catArt = (await call("data/course_categories", "POST", { name: "美术", color: "#62A598" })).id;
  const catTheory = (await call("data/course_categories", "POST", { name: "乐理视唱", color: "#C99A54" })).id;

  const ctPiano1v1 = (await call("data/course_types", "POST", { name: "钢琴精修一对一", category_id: catPiano, format: "individual", capacity: 1 })).id;
  const ctPianoGroup = (await call("data/course_types", "POST", { name: "钢琴小组合奏课", category_id: catPiano, format: "group", capacity: 4 })).id;
  const ctVocal = (await call("data/course_types", "POST", { name: "少儿声乐启蒙", category_id: catVocal, format: "group", capacity: 6 })).id;
  const ctArt = (await call("data/course_types", "POST", { name: "创意素描进阶班", category_id: catArt, format: "group", capacity: 8 })).id;
  const ctTheory = (await call("data/course_types", "POST", { name: "考级视唱练耳", category_id: catTheory, format: "group", capacity: 6 })).id;

  // 3. 学员（含多年龄段与边界案例：多标签、双家长、欠费、归档等）
  const studentSpecs = [
    { name: "陈小雨", gender: "女", grade: "三年级", direction: "钢琴考级", phone: "13800001111" },
    { name: "陈小星", gender: "男", grade: "一年级", direction: "声乐启蒙", phone: "13800001112" },
    { name: "周子涵", gender: "女", grade: "五年级", direction: "钢琴演奏", phone: "13800001113" },
    { name: "林宇航", gender: "男", grade: "四年级", direction: "少儿素描", phone: "13800001114" },
    { name: "沈佳宜", gender: "女", grade: "初二", direction: "音乐艺考", phone: "13800001115" },
    { name: "顾承泽", gender: "男", grade: "六年级", direction: "考级视唱", phone: "13800001116" },
    { name: "许知夏", gender: "女", grade: "二年级", direction: "少儿美术", phone: "13800001117" },
    { name: "欧阳慕云轩（附中特训预备生）", gender: "男", grade: "高二", direction: "钢琴艺考附中冲刺", phone: "13800001118" },
    { name: "陆安琪", gender: "女", grade: "大班", direction: "钢琴启蒙", phone: "13800001119" },
    { name: "赵一鸣", gender: "男", grade: "四年级", direction: "创意色彩", phone: "13800001120" },
  ];
  const students = [];
  for (const sp of studentSpecs) students.push(await call("data/students", "POST", sp));
  const sids = students.map((x) => x.id);

  // 学员个人账号（第 1 位学员） + 家长双子女绑定
  const stuAcc = await call("accounts", "POST", { phone: "13600001111", name: "陈小雨", roles: ["student"], student_id: sids[0] }).catch(() => null);
  if (stuAcc?.id) await setPassword(f, s.t.id, stuAcc.id, "StudentDemo9");
  const gMom = await call("students/" + sids[0] + "/guardians", "POST", { phone: "13800001111", name: "陈妈妈", relation: "mother" });
  await call("students/" + sids[1] + "/guardians", "POST", { phone: "13800001111", name: "陈妈妈", relation: "mother" });
  await call("students/" + sids[0] + "/guardians", "POST", { phone: "13800002222", name: "陈爸爸", relation: "father" });
  await setPassword(f, s.t.id, gMom.user.id, "ParentDemo9");

  // 4. 课时包、缴费、课酬标准
  for (let i = 0; i < 6; i++) {
    await call("credits/packages", "POST", {
      operation_id: "op_" + crypto.randomUUID(),
      student_id: sids[i],
      course_type_id: i % 2 === 0 ? ctPiano1v1 : ctVocal,
      units_total: i === 2 ? 2 : 16,
      unit_price: i % 2 === 0 ? 280 : 180,
    });
  }
  await call("credits/payments", "POST", {
    operation_id: "op_" + crypto.randomUUID(),
    student_id: sids[0],
    amount: 4480,
    paid_at: bjDay(-5),
    method: "微信",
  });
  await call("finance/rates", "POST", {
    operation_id: "op_" + crypto.randomUUID(),
    teacher_id: teachers[0].id,
    course_type_id: ctPiano1v1,
    rate: 140,
    rate_basis: "legacy",
    effective_from: bjDay(-90),
    effective_to: bjDay(180),
  });
  await call("finance/rates", "POST", {
    operation_id: "op_" + crypto.randomUUID(),
    teacher_id: teachers[1].id,
    course_type_id: ctVocal,
    rate: 160,
    rate_basis: "legacy",
    effective_from: bjDay(-90),
    effective_to: bjDay(180),
  });

  // 5. 班级与固定周课表
  const clsPiano = await call("tools/classes", "POST", {
    name: "周六钢琴合奏一班",
    course_type_id: ctPianoGroup,
    teacher_id: teachers[0].id,
    location_id: rooms[0].id,
    date_from: bjDay(-30),
    date_to: bjDay(120),
    status: "active",
    note: "重点训练四手联弹与多声部合奏",
  });
  await call("tools/classes/" + clsPiano.id + "/members", "POST", {
    student_ids: [sids[0], sids[2], sids[8]],
  });
  const clsArt = await call("tools/classes", "POST", {
    name: "周日少儿素描创作班",
    course_type_id: ctArt,
    teacher_id: teachers[2].id,
    location_id: rooms[2].id,
    date_from: bjDay(-30),
    date_to: bjDay(120),
    status: "active",
    note: "石膏几何体、静物素描与创意造型",
  });
  await call("tools/classes/" + clsArt.id + "/members", "POST", {
    student_ids: [sids[3], sids[6], sids[9]],
  });
  await call("data/schedule_templates", "POST", {
    title: "每周二陈小雨钢琴一对一",
    weekday: 2,
    start_time: "16:30",
    duration: 45,
    units: 1,
    teacher_id: teachers[0].id,
    course_type_id: ctPiano1v1,
    location_id: rooms[0].id,
    mode: "offline",
    date_from: bjDay(-30),
    date_to: bjDay(120),
    class_id: null,
    active: 1,
    student_ids: [sids[0]],
  });
  await call("data/schedule_templates", "POST", {
    title: "周六钢琴合奏一班固定课",
    weekday: 6,
    start_time: "10:00",
    duration: 60,
    units: 1,
    teacher_id: teachers[0].id,
    course_type_id: ctPianoGroup,
    location_id: rooms[0].id,
    mode: "offline",
    date_from: bjDay(-30),
    date_to: bjDay(120),
    class_id: clsPiano.id,
    active: 1,
    student_ids: [sids[0], sids[2], sids[8]],
  });

  // 6. 排课：昨天已销课、今天过期未销课、今天进行中/即将开课、未来一周课程、请假待补课、老师待审核提交
  const yesterday = bjDay(-1);
  const today = bjDay(0);
  const completedId = (
    await call("data/lessons", "POST", {
      start_at: yesterday + "T15:00",
      teacher_id: teachers[0].id,
      course_type_id: ctPiano1v1,
      location_id: rooms[0].id,
      duration: 45,
      units: 1,
      student_ids: [sids[0]],
      force: true,
    })
  ).id;

  // 今天上午一节待销课（含请假待补课）
  const leaveLessonId = (
    await call("data/lessons", "POST", {
      start_at: yesterday + "T18:30",
      teacher_id: teachers[1].id,
      course_type_id: ctVocal,
      location_id: rooms[1].id,
      duration: 60,
      units: 1,
      student_ids: [sids[1], sids[4]],
      force: true,
    })
  ).id;
  const leaveLesson = await s.r.businessGet("lessons", leaveLessonId);
  const leaveRev = await call("lessons/" + leaveLessonId + "/review").catch(() => null);
  const part1 = leaveRev?.participants?.[0];
  if (part1) {
    await call("credits/lessons/" + leaveLessonId + "/attendance", "POST", {
      operation_id: "op_" + crypto.randomUUID(),
      lesson_version: leaveLesson.version,
      participants: [{ id: part1.id, version: part1.version, attendance: "student_leave" }],
    }).catch(() => {});
  }

  // 今日课程（线上课 + 线下组课 + 艺考特训）
  await call("data/lessons", "POST", {
    start_at: today + "T16:00",
    teacher_id: teachers[0].id,
    course_type_id: ctPianoGroup,
    location_id: rooms[0].id,
    duration: 45,
    units: 1,
    class_id: clsPiano.id,
    student_ids: [sids[0], sids[2], sids[8]],
    force: true,
  });
  const pendingReviewLessonId = (
    await call("data/lessons", "POST", {
      start_at: yesterday + "T17:00",
      teacher_id: teachers[0].id,
      course_type_id: ctPianoGroup,
      location_id: rooms[0].id,
      duration: 45,
      units: 1,
      class_id: clsPiano.id,
      student_ids: [sids[0], sids[2], sids[8]],
      force: true,
    })
  ).id;
  await call("data/lessons", "POST", {
    start_at: today + "T19:00",
    teacher_id: teachers[2].id,
    course_type_id: ctArt,
    location_id: rooms[2].id,
    duration: 60,
    units: 2,
    class_id: clsArt.id,
    student_ids: [sids[3], sids[6], sids[9]],
    force: true,
  });
  await call("data/lessons", "POST", {
    start_at: today + "T20:30",
    teacher_id: teachers[1].id,
    course_type_id: ctTheory,
    mode: "online",
    duration: 45,
    units: 1,
    student_ids: [sids[4], sids[5]],
    force: true,
  });
  for (let d = 1; d <= 5; d++) {
    await call("data/lessons", "POST", {
      start_at: bjDay(d) + (d % 2 ? "T15:30" : "T17:00"),
      teacher_id: teachers[d % 3].id,
      course_type_id: d % 2 ? ctPiano1v1 : ctArt,
      location_id: rooms[d % 3].id,
      duration: 45,
      units: 1,
      student_ids: [sids[d % 6]],
      force: true,
    });
  }

  // 教师课后反馈（已确认一条 + 待审核一条）
  const tTok = await tokenFor(teacherAcc.id);
  const revDone = await call("lessons/" + completedId + "/review", "GET", undefined, tTok);
  const sub1 = await call(
    "lessons/" + completedId + "/review",
    "POST",
    {
      operation_id: "op_" + crypto.randomUUID(),
      kind: "attendance",
      previous_id: revDone.submission?.id || null,
      previous_version: revDone.submission?.version,
      comment_fingerprint: revDone.comment_fingerprint,
      public_text: "重点练习了巴赫《小步舞曲》左手连奏与呼吸控制",
      homework: "每天分手慢练 3 遍，节拍器 68 拍/分",
      people: revDone.participants.map((p) => ({
        participant_id: p.id,
        student_id: p.student_id,
        attendance: "attended",
        comment: "手型保持稳固，读谱准确率明显提升",
      })),
      personal: revDone.participants.map((p) => ({
        student_id: p.student_id,
        tags: ["手型稳", "音色明亮"],
        repertoire_ids: [],
        note: "本周识谱速度明显提升",
        message: {
          learned: "巴赫《小步舞曲》前 16 小节双声部衔接",
          good: "右手旋律线条流畅、手腕放松自然",
          attention: "第 9 小节左手跨度较大，注意落键重心",
          homework: "每天分手慢练 15 分钟，合手 68 速度一遍",
        },
        image_ids: [],
      })),
    },
    tTok,
  );
  if (sub1?.submission?.id) {
    await call("submissions/" + sub1.submission.id + "/confirm", "POST", {
      operation_id: "op_" + crypto.randomUUID(),
      version: sub1.submission.version || 1,
    });
  }
  const completedLesson = await s.r.businessGet("lessons", completedId);
  if (completedLesson.status === "planned") {
    await call("credits/lessons/" + completedId + "/status", "POST", {
      operation_id: "op_" + crypto.randomUUID(),
      lesson_version: completedLesson.version,
      status: "completed",
    });
  }
  const revPending = await call("lessons/" + pendingReviewLessonId + "/review", "GET", undefined, tTok);
  await call(
    "lessons/" + pendingReviewLessonId + "/review",
    "POST",
    {
      operation_id: "op_" + crypto.randomUUID(),
      kind: "attendance",
      previous_id: revPending.submission?.id || null,
      previous_version: revPending.submission?.version,
      comment_fingerprint: revPending.comment_fingerprint,
      public_text: "四手联弹节奏合拍训练与强弱对比",
      homework: "各声部巩固各自节奏型",
      people: revPending.participants.map((p) => ({
        participant_id: p.id,
        student_id: p.student_id,
        attendance: "attended",
        comment: "合奏倾听意识不错",
      })),
    },
    tTok,
  );

  // 7. 招生线索、跟进任务、转介绍、报价课程与课程方案
  for (const ld of [
    { name: "唐语桐", phone: "13500010001", stage: "new", source: "大众点评", direction: "钢琴启蒙", grade: "二年级", note: "孩子 7 岁，周末方便试听" },
    { name: "方知远", phone: "13500010002", stage: "contacted", source: "老生转介绍", direction: "少儿素描", grade: "四年级", next_followup: bjDay(0), note: "约周六下午参观画室" },
    { name: "宋思琪", phone: "13500010003", stage: "trial", source: "小红书", direction: "声乐考级", grade: "五年级", next_followup: bjDay(-1), note: "已完成声乐测评试听" },
    { name: "魏子墨", phone: "13500010004", stage: "trial", source: "线下地推", direction: "钢琴考级系统班", grade: "三年级", next_followup: bjDay(1), note: "已发半年学习方案，家长对比预算中" },
    { name: "孟浩然", phone: "13500010006", stage: "lost", source: "朋友介绍", direction: "视唱练耳", grade: "初一", note: "住址搬迁暂不报名" },
  ]) {
    await call("tools/leads", "POST", ld);
  }
  await call("tools/followup_tasks", "POST", {
    student_id: sids[2],
    title: "周子涵剩余课时不足，沟通钢琴四级备考续费",
    due_date: today,
    assignee_id: academicAcc.id,
    done: false,
  });
  await call("tools/followup_tasks", "POST", {
    student_id: sids[0],
    title: "回访陈妈妈巴赫曲目练习进度",
    due_date: bjDay(-1),
    assignee_id: academicAcc.id,
    done: false,
  });

  // 报价课程 + 课程方案 + 分享链接
  const stageTypes = (await call("settings/stage-types")).items.filter((x) => x.subject === "music_interest");
  const qcPiano = await call("settings/courses", "POST", {
    subject: "music_interest",
    name: "钢琴一对一 45 分钟",
    group: "主修",
    form: "one_to_one",
    minutes: 45,
    pricing: { mode: "per_unit", amount: 280, unit_label: "课时" },
  });
  const qcTheory = await call("settings/courses", "POST", {
    subject: "music_interest",
    name: "乐理视唱小班",
    group: "基础乐科",
    form: "small_class",
    minutes: 60,
    pricing: { mode: "per_term", amount: 1600, unit_label: "期" },
  });
  const pDraft = await call("plans", "POST", {
    student_id: sids[0],
    subject: "music_interest",
    title: "陈小雨 2026 秋季钢琴四级提升方案",
    style: { pack_id: "stp_folio" },
  });
  await call("plans/" + pDraft.id, "PUT", {
    ...pDraft,
    modules: {
      ...pDraft.modules,
      assessment: { visible: true, text: "孩子手部自然条件好，乐感强，目前识谱速度有提升空间，建议主修+视唱双线推进。" },
      path: {
        visible: true,
        stages: [
          { key: "tmp_stage_1", stage_type_id: stageTypes[0]?.id, name: "手型与识谱强化期", start: today, end: bjDay(60) },
          { key: "tmp_stage_2", stage_type_id: stageTypes[1]?.id || stageTypes[0]?.id, name: "考级曲目精雕期", start: bjDay(61), end: bjDay(150) },
        ],
      },
      courses: {
        visible: true,
        lines: [
          { line_id: "tmp_line_1", stage_key: "tmp_stage_1", course_id: qcPiano.id, qty: { units: 16 }, frequency_text: "每周 2 节", note: "打牢手型与读谱" },
          { line_id: "tmp_line_2", stage_key: "tmp_stage_2", course_id: qcTheory.id, qty: { terms: 1 }, frequency_text: "每周 1 节", note: "冲刺视唱考级" },
        ],
      },
    },
  });
  await call("plans/" + pDraft.id + "/send", "POST", { operation_id: "op_" + crypto.randomUUID() }).catch(() => {});

  // v2 课程方案 + 公开分享链接 + 机构模板 + 招生内容文稿
  const ws = await s.r.planWorkspace();
  const dV2 = blankV2({ student_id: sids[1], subject: "music_interest", title: "陈小星 2026 声乐与乐理双提升方案", style: { pack_id: "stp_folio" }, date: today });
  dV2.modules.basic.student_name = "陈小星";
  dV2.modules.basic.grade = "四年级";
  dV2.modules.assessment.text = "气息支撑稳定，高音区可逐步扩展音域，建议一对一声乐为主并搭配视唱乐理小班。";
  dV2.modules.path.stages = [
    { key: "tmp_v2_s1", name: "发声共鸣基础期", stage_type_id: stageTypes[0]?.id || null, start_month: today.slice(0, 7), end_month: bjDay(90).slice(0, 7), goals: ["建立腹式呼吸习惯"], nodes: [] },
    { key: "tmp_v2_s2", name: "舞台作品精排期", stage_type_id: stageTypes[1]?.id || null, start_month: bjDay(91).slice(0, 7), end_month: bjDay(180).slice(0, 7), goals: ["完成 2 首音乐会级保留曲目"], nodes: [] },
  ];
  dV2.modules.courses.lines = [
    { line_id: "tmp_v2_l1", stage_key: "tmp_v2_s1", group_id: null, pricing_source: "catalog", course_id: qcPiano.id, qty: { units: 12 }, frequency_text: "每周 1 节" },
    { line_id: "tmp_v2_l2", stage_key: "tmp_v2_s2", group_id: null, pricing_source: "catalog", course_id: qcPiano.id, qty: { units: 8 }, frequency_text: "每周 1 节" },
  ];
  const pV2 = await call("plans", "POST", { doc: dV2, expected_price_list_rev: ws.price_list_rev });
  const tplPrev = await call("plans/" + pV2.id + "/template-preview", "POST", { version: pV2.version }).catch((e) => { console.warn("[demo-seed] template-preview skipped:", e?.message); return null; });
  if (tplPrev?.doc) {
    await call("plan-templates", "POST", {
      name: "少儿兴趣双阶段标准模板",
      description: "先打呼吸与读谱基础，后进入作品展示期",
      applicability: { subject: "music_interest", directions: ["声乐", "钢琴"], grades: ["三年级", "四年级"], budget: { min: 3000, max: 12000, period: "year" }, target_types: ["interest"] },
      source: { plan_id: pV2.id, version: pV2.version },
      doc: tplPrev.doc,
    }).catch((e) => console.warn("[demo-seed] plan-templates skipped:", e?.message));
  }
  const ack = await call("plans/" + pV2.id + "/send", "POST", { operation_id: "op_" + crypto.randomUUID() }).catch(() => null);
  let shareToken = "";
  if (ack) {
    const shareRes = await call("plans/" + pV2.id + "/share-links", "POST", { expires_in_days: 30 }).catch(() => null);
    shareToken = shareRes?.token || (shareRes?.url ? String(shareRes.url).split("/s/")[1] || "" : "");
  }
  const art = await call("content", "POST", { type: "article", title: "2026 秋季青少年钢琴与声乐测评开放日", status: "draft" }).catch(() => null);
  if (art?.id) {
    await call("content/" + art.id, "PUT", {
      version: art.version,
      title: "2026 秋季青少年钢琴与声乐测评开放日",
      blocks: [
        { type: "heading", level: 2, text: "为什么建议每学期做一次专业音乐测评？" },
        { type: "paragraph", text: "很多孩子练琴半年却进步慢，问题往往不在练习时长，而在指法习惯与视奏能力没有同步建立。" },
        { type: "bullets", items: ["一对一手型与音色诊断", "基础视唱练耳节奏能力评估", "定制可落地的半年学习路线与预算方案"] },
      ],
    }).catch(() => {});
  }
  await call("content", "POST", { type: "moments", title: "周末公益合唱体验营报名", status: "draft" }).catch(() => {});

  // 8. 成长报告与曲目档案
  await call("repertoire", "POST", { student_id: sids[0], name: "巴赫《G 大调小步舞曲》", stage: "精雕句法", status: "active" }).catch(() => {});
  const repClasses = (await call("settings/report-classes")).items || [];
  const repClass = repClasses.find((c) => !c.options?.require_artwork) || repClasses[0];
  if (repClass) {
    const batch = await call("report-batches", "POST", {
      name: "2026 秋季阶段成长报告",
      from: bjDay(-30),
      to: today,
      report_class_id: repClass.id,
      teacher_id: teachers[0].id,
      student_ids: [sids[0], sids[2]],
    });
    const r0 = batch.reports?.[0];
    if (r0) {
      await call(
        "reports/" + r0.id,
        "PUT",
        {
          version: r0.version,
          scores: (r0.dimensions_snapshot || []).map((d) => ({ key: d.key, value: 4 })),
          texts: {
            progress: "三个月内识谱准确率提升明显，能独立视奏 16 小节双声部小品。",
            focus: "高音区指尖支撑与长乐句呼吸延续感仍可进一步打磨。",
            next_goals: ["独立背谱完整演奏 1 首曲目", "保持每天 20 分钟节奏型巩固"],
            teacher_note: "小雨每次来上课都非常专注，继续保持每天 20 分钟慢练习惯！",
            home_practice: ["每天节拍器慢练 15 分钟", "巩固音阶与琶音指法"],
          },
        },
        tTok,
      ).catch((e) => console.warn("[demo-seed] report save skipped:", e?.message));
      const rReady = await call("reports/" + r0.id + "/ready", "POST", {}, tTok).catch((e) => { console.warn("[demo-seed] report ready skipped:", e?.message); return null; });
      if (rReady?.id) await call("reports/" + r0.id + "/publish", "POST", {}).catch((e) => console.warn("[demo-seed] report publish skipped:", e?.message));
    }
  }

  return {
    slug: s.t.slug,
    tenantId: s.t.id,
    origin,
    shareToken,
    credentials: {
      supervisor: "13911112222 / PhaseTwoSecure9",
      academic: "13911113333 / AcademicDemo9",
      finance: "13911114444 / FinanceDemo9",
      teacher: "13700001111 / TeacherDemo9",
      student: "13600001111 / StudentDemo9",
      parent: "13800001111 / ParentDemo9",
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const PORT = Number(process.env.DEMO_PORT || 4190);
  const f = await fixture();
  const origin = "http://localhost:" + PORT;
  const info = await seedDemoAcademy(f, origin);
  const server = http.createServer(async (req, res) => {
    try {
      const host = req.headers.host || "localhost:" + PORT;
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const headers = { ...req.headers };
      if (host.startsWith("127.0.0.1")) {
        headers["cf-access-jwt-assertion"] = f.access;
        headers.cookie = f.adminCookie;
      }
      const response = await f.request("http://" + host + req.url, {
        method: req.method,
        headers,
        redirect: "manual",
        body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks),
      });
      const out = {};
      response.headers.forEach((v, k) => (out[k] = v));
      const cookies = response.headers.getSetCookie?.() || [];
      if (cookies.length) out["set-cookie"] = cookies;
      res.writeHead(response.status, out);
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (e) {
      res.writeHead(500);
      res.end("demo server error: " + e.message);
    }
  });
  server.listen(PORT, "127.0.0.1", () => {
    console.log("演示系统已启动：" + origin + "/" + info.slug + "/login");
    console.log(JSON.stringify(info, null, 2));
  });
}

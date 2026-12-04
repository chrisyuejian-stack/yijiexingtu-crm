import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./support.mjs";
import { setup, request, mutate, accountToken, pack } from "./fixtures-credit.mjs";
import { can, modules } from "../src/server/permissions.js";
import { rolesInput } from "../src/server/accounts.js";
import { backupTables } from "../src/server/backup-model.js";
import { bytes, b64, sha } from "../src/server/core.js";

const ok = (r, code = 200) => {
  assert.equal(r.status, code, r.text);
  assert.ok(r.queries <= 40, `query budget exceeded: ${r.queries}`);
  return r.body;
};

async function loginSlug(s, phone, password) {
  const response = await s.f.request(
    "https://school.test/" + s.t.slug + "/api/login",
    {
      method: "POST",
      headers: {
        Origin: "https://school.test",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        phone,
        password,
        turnstile: "fixture-valid",
      }),
    },
  );
  const text = await response.text();
  const body = text.startsWith("{") ? JSON.parse(text) : {};
  const setCookie = response.headers.get("set-cookie") || "";
  const match = /channel_session=([^;]+)/.exec(setCookie);
  return {
    status: response.status,
    body,
    text,
    token: match ? match[1] : "",
  };
}

test("#109 外部渠道全生命周期：创建、首次改密、只读门户脱敏、转正收款零金额泄漏", async () => {
  const f = await fixture();
  try {
    const s = { ...(await setup(f, 1, "chan1")), f };

    // 1. Supervisor creates external channel
    const created = ok(
      await request(s, "channels", "POST", {
        name: "星光合作画室",
        contact_name: "林老师",
        phone: "13800135678",
        note: "内部返点备注：严禁渠道可见",
      }),
      201,
    );
    assert.ok(created.channel.id.startsWith("chn_"));
    assert.equal(created.channel.name, "星光合作画室");
    assert.equal(created.channel.contact_name, "林老师");
    assert.equal(created.channel.phone, "***5678");
    assert.equal(created.channel.phone_last4, "5678");
    assert.equal(created.channel.status, "active");
    assert.equal(created.account.phone, "***5678");
    assert.deepEqual(created.account.roles, ["channel"]);
    assert.ok(created.temporary_password && created.temporary_password.length >= 10);

    // Duplicate phone rejected with 409
    const dup = await request(s, "channels", "POST", {
      name: "重复手机渠道",
      phone: "13800135678",
    });
    assert.equal(dup.status, 409);
    assert.match(dup.text, /该手机号已注册账号/);

    // Verify phone is encrypted at rest in both users and channels
    const rawChannel = f.db.raw
      .prepare("SELECT phone_enc FROM channels WHERE tenant_id=? AND id=?")
      .get(s.t.id, created.channel.id);
    assert.ok(!rawChannel.phone_enc.includes("13800135678"));

    // 2. Channel logs in via /:slug/api/login -> must_change=true
    const login1 = await loginSlug(s, "13800135678", created.temporary_password);
    assert.equal(login1.status, 200, login1.text);
    assert.equal(login1.body.must_change, true);
    assert.ok(login1.token);

    // While must_change=1: /api/me is allowed, /api/channel-portal is blocked by PASSWORD_CHANGE_REQUIRED
    const me1 = ok(await request(s, "me", "GET", undefined, login1.token));
    assert.equal(me1.channel.id, created.channel.id);
    assert.equal(me1.channel.name, "星光合作画室");
    assert.equal(me1.tenant_slug, s.t.slug);
    assert.ok(me1.brand && typeof me1.brand.name === "string");
    // Must NEVER leak internal policy, limits, labels, capabilities
    assert.equal("policy" in me1, false);
    assert.equal("limits" in me1, false);
    assert.equal("labels" in me1, false);
    assert.equal("capabilities" in me1, false);

    const blockedPortal = await request(
      s,
      "channel-portal",
      "GET",
      undefined,
      login1.token,
    );
    assert.equal(blockedPortal.status, 403);
    assert.equal(blockedPortal.body.code, "PASSWORD_CHANGE_REQUIRED");

    // 3. Channel changes initial password -> old session revoked -> re-login
    const newPw = "ChannelSafe9X!2026";
    ok(
      await request(
        s,
        "password",
        "POST",
        { old_password: created.temporary_password, password: newPw },
        login1.token,
      ),
    );
    const afterPwOldSession = await request(
      s,
      "channel-portal",
      "GET",
      undefined,
      login1.token,
    );
    assert.equal(afterPwOldSession.status, 401);

    const login2 = await loginSlug(s, "13800135678", newPw);
    assert.equal(login2.status, 200, login2.text);
    assert.equal(login2.body.must_change, false);
    const chanToken = login2.token;

    // 4. Create leads bound to channel + unbound lead, send messages, convert lead & record tuition
    const leadTrial = ok(
      await request(s, "tools/leads", "POST", {
        name: "王小明",
        phone: "13911112222",
        parent_phone: "13933334444",
        direction: "声乐",
        stage: "trial",
        trial_at: "2026-11-05T14:00",
        note: "家长预算极高，内部跟进秘密备注",
        channel_id: created.channel.id,
      }),
    );
    const leadEnroll = ok(
      await request(s, "tools/leads", "POST", {
        name: "李小红",
        phone: "13955556666",
        parent_phone: "13977778888",
        direction: "钢琴",
        stage: "contacted",
        note: "内部高危机密备忘",
        channel_id: created.channel.id,
      }),
    );
    const leadUnbound = ok(
      await request(s, "tools/leads", "POST", {
        name: "自有线索",
        phone: "13988889999",
        stage: "new",
      }),
    );

    // Post channel-level message and lead-level messages
    const chMsg = ok(
      await request(s, "channels/" + created.channel.id + "/messages", "POST", {
        body: "本月招生合作同步通知",
      }),
      201,
    );
    assert.equal(chMsg.message.lead_id, null);

    const leadMsg1 = ok(
      await request(s, "channels/" + created.channel.id + "/messages", "POST", {
        lead_id: leadEnroll.id,
        body: "已预约周六试听",
      }),
      201,
    );
    const leadMsg2 = ok(
      await request(s, "channels/" + created.channel.id + "/messages", "POST", {
        lead_id: leadEnroll.id,
        body: "试听满意，已办理入学",
      }),
      201,
    );
    assert.equal(leadMsg1.message.lead_id, leadEnroll.id);
    assert.equal(leadMsg2.message.lead_id, leadEnroll.id);

    // Reject posting lead-level message for unbound lead
    const wrongLeadMsg = await request(
      s,
      "channels/" + created.channel.id + "/messages",
      "POST",
      { lead_id: leadUnbound.id, body: "不应允许" },
    );
    assert.equal(wrongLeadMsg.status, 400);

    // Convert leadEnroll to student and record package + tuition payment of 12800 yuan
    const leadEnrollDetail = ok(await request(s, "tools/leads/" + leadEnroll.id));
    assert.equal(leadEnrollDetail.record.channel_id, created.channel.id);
    assert.equal(leadEnrollDetail.record.channel_name, "星光合作画室");
    assert.equal(leadEnrollDetail.record.channel_message_count, 2);

    const converted = ok(
      await request(s, "tools/leads/" + leadEnroll.id + "/convert", "POST", {
        version: leadEnrollDetail.record.version,
      }),
    );
    assert.ok(converted.student_id);
    const pkgId = await pack(s, converted.student_id, 10, s.type);
    ok(
      await mutate(s, "credits/payments", {
        student_id: converted.student_id,
        package_id: pkgId,
        amount: 12800,
        paid_at: "2026-11-06",
        method: "wechat",
        note: "全款学费12800元",
      }),
    );

    // 5. Channel accesses GET /api/channel-portal -> verify strict masking & summary
    const portal = ok(
      await request(s, "channel-portal", "GET", undefined, chanToken),
    );
    assert.equal(portal.channel.id, created.channel.id);
    assert.equal(portal.channel.name, "星光合作画室");
    assert.deepEqual(portal.summary, {
      total: 2,
      trial_count: 2,
      enrolled_count: 1,
    });
    assert.equal(portal.messages.length, 1);
    assert.equal(portal.messages[0].body, "本月招生合作同步通知");
    assert.equal(portal.leads.length, 2);

    const enrolledView = portal.leads.find((l) => l.id === leadEnroll.id);
    assert.ok(enrolledView);
    assert.equal(enrolledView.phone, "***6666");
    assert.equal(enrolledView.phone_last4, "6666");
    assert.equal(enrolledView.enrolled, true);
    assert.equal(enrolledView.status_label, "已签约");
    assert.equal(enrolledView.message_count, 2);
    assert.equal(enrolledView.latest_message.body, "试听满意，已办理入学");

    // Verify strict absence of sensitive / internal / monetary data in portal payload
    const portalJson = JSON.stringify(portal);
    for (const forbidden of [
      "13911112222",
      "13933334444",
      "13955556666",
      "13977778888",
      "13800135678",
      "内部跟进秘密备注",
      "内部高危机密备忘",
      "内部返点备注",
      "12800",
      "phone_enc",
      "parent_phone_enc",
      "student_id",
      converted.student_id,
      leadUnbound.id,
    ]) {
      assert.ok(!portalJson.includes(forbidden), `portal leaked: ${forbidden}`);
    }
    for (const lead of portal.leads) {
      assert.equal("note" in lead, false);
      assert.equal("student_id" in lead, false);
      assert.equal("phone_enc" in lead, false);
      assert.equal("parent_phone_enc" in lead, false);
      assert.equal("amount" in lead, false);
      assert.equal("tuition" in lead, false);
    }

    // 6. Channel accesses GET /api/channel-portal/leads/:id -> strict masking + messages
    const detail = ok(
      await request(
        s,
        "channel-portal/leads/" + leadEnroll.id,
        "GET",
        undefined,
        chanToken,
      ),
    );
    assert.equal(detail.lead.id, leadEnroll.id);
    assert.equal(detail.lead.phone, "***6666");
    assert.equal(detail.lead.enrolled, true);
    assert.equal(detail.lead.status_label, "已签约");
    assert.equal(detail.lead.message_count, 2);
    assert.equal(detail.messages.length, 2);
    // Newest-first ordering
    assert.equal(detail.messages[0].body, "试听满意，已办理入学");
    assert.equal(detail.messages[1].body, "已预约周六试听");
    const detailJson = JSON.stringify(detail);
    for (const forbidden of [
      "13955556666",
      "13977778888",
      "内部高危机密备忘",
      "12800",
      "student_id",
      "phone_enc",
      "parent_phone_enc",
      converted.student_id,
    ]) {
      assert.ok(!detailJson.includes(forbidden), `lead detail leaked: ${forbidden}`);
    }
    assert.equal("note" in detail.lead, false);

    // Channel cannot access unbound lead via portal
    assert.equal(
      (
        await request(
          s,
          "channel-portal/leads/" + leadUnbound.id,
          "GET",
          undefined,
          chanToken,
        )
      ).status,
      404,
    );

    // Verify backupTables registration matches actual SQLite schema
    for (const name of ["leads", "channels", "channel_messages"]) {
      assert.ok(backupTables[name], `missing backupTables.${name}`);
      const cols = f.db.raw
        .prepare("PRAGMA table_info(" + name + ")")
        .all()
        .map((c) => c.name);
      assert.deepEqual(cols, backupTables[name].columns, name);
    }
  } finally {
    f.restore();
  }
});

test("#109 角色权限边界：consultant/academic 读与留言、禁止管渠道；finance/teacher/student 全拒；channel 严格隔离", async () => {
  const f = await fixture();
  try {
    const s = { ...(await setup(f, 1, "chan2")), f };
    const consultant = await accountToken(s, ["consultant"]);
    const academic = await accountToken(s, ["academic"]);
    const finance = await accountToken(s, ["finance"]);
    const teacherRes = await s.call("accounts", "POST", {
      name: "教师账号",
      phone: "139" + String(Math.floor(Math.random() * 1e8)).padStart(8, "0"),
      roles: ["teacher"],
      teacher_id: s.teacher,
    });
    assert.equal(teacherRes.status, 201, teacherRes.text);
    s.f.db.raw
      .prepare("UPDATE users SET must_change=0 WHERE tenant_id=? AND id=?")
      .run(s.t.id, teacherRes.body.id);
    const teacherUser = await s.r.user(teacherRes.body.id);
    const teacherTok = b64(bytes(32));
    await s.r.createSession(await sha(teacherTok), teacherUser, { ip: "test", ua: "chan" });
    const teacher = { token: teacherTok, id: teacherUser.id };
    const student = await accountToken(s, ["student"], s.students[0]);

    const created = ok(
      await request(s, "channels", "POST", {
        name: "启航升学合作点",
        contact_name: "陈老师",
        phone: "13800136666",
      }),
      201,
    );
    const chId = created.channel.id;

    // consultant & academic: CAN read /api/channels, bind lead channel, post & read messages
    for (const staff of [consultant, academic]) {
      const list = ok(await request(s, "channels", "GET", undefined, staff.token));
      assert.equal(list.items.length, 1);

      const lead = ok(
        await request(
          s,
          "tools/leads",
          "POST",
          {
            name: "线索-" + staff.id.slice(-4),
            phone: "1370000" + String(Math.floor(1000 + Math.random() * 8999)),
            channel_id: chId,
          },
          staff.token,
        ),
      );
      ok(
        await request(
          s,
          "channels/" + chId + "/messages",
          "POST",
          { lead_id: lead.id, body: "跟进留言" },
          staff.token,
        ),
        201,
      );
      const msgs = ok(
        await request(
          s,
          "channels/" + chId + "/messages?lead_id=" + lead.id,
          "GET",
          undefined,
          staff.token,
        ),
      );
      assert.equal(msgs.items.length, 1);

      // CANNOT create, patch, disable, or reset-password on channels (403)
      assert.equal(
        (
          await request(
            s,
            "channels",
            "POST",
            { name: "非法渠道", phone: "13800137777" },
            staff.token,
          )
        ).status,
        403,
      );
      assert.equal(
        (
          await request(
            s,
            "channels/" + chId,
            "PATCH",
            { version: 1, name: "改名" },
            staff.token,
          )
        ).status,
        403,
      );
      assert.equal(
        (
          await request(
            s,
            "channels/" + chId + "/reset-password",
            "POST",
            {},
            staff.token,
          )
        ).status,
        403,
      );
    }

    // Filter leads by ?channel_id=<id> and ?channel_id=none
    ok(await request(s, "tools/leads", "POST", { name: "无渠道线索" }));
    const byChannel = ok(
      await request(s, "tools/leads?channel_id=" + chId, "GET", undefined, consultant.token),
    );
    assert.equal(byChannel.items.length, 2);
    assert.ok(byChannel.items.every((l) => l.channel_id === chId && l.channel_name === "启航升学合作点"));

    const noChannel = ok(
      await request(s, "tools/leads?channel_id=none", "GET", undefined, consultant.token),
    );
    assert.equal(noChannel.items.length, 1);
    assert.equal(noChannel.items[0].channel_id, null);
    assert.equal(noChannel.items[0].channel_name, null);

    // finance, teacher, student get 403 on all /api/channels* and /api/channel-portal
    for (const blocked of [finance, teacher, student]) {
      assert.equal(
        (await request(s, "channels", "GET", undefined, blocked.token)).status,
        403,
      );
      assert.equal(
        (
          await request(
            s,
            "channels",
            "POST",
            { name: "x", phone: "13800139999" },
            blocked.token,
          )
        ).status,
        403,
      );
      assert.equal(
        (
          await request(
            s,
            "channels/" + chId + "/messages",
            "GET",
            undefined,
            blocked.token,
          )
        ).status,
        403,
      );
      assert.equal(
        (
          await request(
            s,
            "channels/" + chId + "/messages",
            "POST",
            { body: "hi" },
            blocked.token,
          )
        ).status,
        403,
      );
      assert.equal(
        (await request(s, "channel-portal", "GET", undefined, blocked.token)).status,
        403,
      );
    }

    // Channel role login + password change -> strict isolation across all internal APIs
    const l1 = await loginSlug(s, "13800136666", created.temporary_password);
    assert.equal(l1.status, 200);
    ok(
      await request(
        s,
        "password",
        "POST",
        { old_password: created.temporary_password, password: "ChannelOnly9Y!2026" },
        l1.token,
      ),
    );
    const l2 = await loginSlug(s, "13800136666", "ChannelOnly9Y!2026");
    assert.equal(l2.status, 200);
    const chanToken = l2.token;

    const forbiddenEndpoints = [
      ["tools/leads", "GET"],
      ["tools/leads", "POST", { name: "越权" }],
      ["channels", "GET"],
      ["data/students", "GET"],
      ["c3/report", "GET"],
      ["c3/leads-summary", "GET"],
      ["search?q=a", "GET"],
      ["read-batch", "POST", { requests: [{ path: "/api/tools/leads" }] }],
      ["accounts", "GET"],
      ["rights", "PUT", { role: "academic", module: "leads", action: "read", allowed: true }],
    ];
    for (const [path, method, payload] of forbiddenEndpoints) {
      const res = await request(s, path, method, payload, chanToken);
      assert.equal(res.status, 403, `expected 403 on ${method} ${path}, got ${res.status}`);
    }

    // Account creation & escalation guards
    assert.throws(() => rolesInput(["channel", "consultant"]), /角色组合不正确/);
    assert.equal(
      (
        await request(s, "accounts", "POST", {
          name: "越权建渠道",
          phone: "13800138888",
          roles: ["channel"],
        })
      ).status,
      400,
    );
    const acctDetail = ok(await request(s, "accounts/" + created.account.id));
    assert.equal(
      (
        await request(s, "accounts/" + created.account.id, "PATCH", {
          name: "提权测试",
          roles: ["consultant"],
          active: true,
          version: acctDetail.user.version,
        })
      ).status,
      400,
    );

    // permissions.can() never grants any module to channel-only role
    const fullPolicy = {
      modules: Object.fromEntries(modules.map((m) => [m, true])),
      settings: {},
      rights: [],
    };
    const channelUser = { id: created.account.id, roles: ["channel"] };
    for (const mod of modules) {
      assert.equal(can(channelUser, fullPolicy, mod, "read", channelUser), false, `channel should not read ${mod}`);
      assert.equal(can(channelUser, fullPolicy, mod, "update", channelUser), false, `channel should not update ${mod}`);
    }
  } finally {
    f.restore();
  }
});

test("#109 跨机构隔离 + 停用/重置密码即时踢会话 + 停用渠道禁止新绑定", async () => {
  const f = await fixture();
  try {
    const tenantA = { ...(await setup(f, 1, "chana")), f };
    const tenantB = { ...(await setup(f, 1, "chanb")), f };

    // Create Channel in Tenant A
    const chA = ok(
      await request(tenantA, "channels", "POST", {
        name: "A机构渠道",
        phone: "13800131111",
      }),
      201,
    );
    const lA1 = await loginSlug(tenantA, "13800131111", chA.temporary_password);
    ok(
      await request(
        tenantA,
        "password",
        "POST",
        { old_password: chA.temporary_password, password: "TenantAChan9Z!2026" },
        lA1.token,
      ),
    );
    const lA2 = await loginSlug(tenantA, "13800131111", "TenantAChan9Z!2026");
    let tokenA = lA2.token;

    // Create lead in Tenant A bound to chA and lead in Tenant B
    const leadA = ok(
      await request(tenantA, "tools/leads", "POST", {
        name: "A线索",
        channel_id: chA.channel.id,
      }),
    );
    const leadB = ok(
      await request(tenantB, "tools/leads", "POST", {
        name: "B线索",
      }),
    );

    // Cross-tenant: Tenant A channel cannot view Tenant B lead; Tenant B staff cannot bind Tenant A channel
    assert.equal(
      (
        await request(
          tenantA,
          "channel-portal/leads/" + leadB.id,
          "GET",
          undefined,
          tokenA,
        )
      ).status,
      404,
    );
    assert.equal(
      (
        await request(tenantB, "tools/leads", "POST", {
          name: "跨租户绑定",
          channel_id: chA.channel.id,
        })
      ).status,
      404,
    );
    assert.equal(
      (
        await request(
          tenantB,
          "channels/" + chA.channel.id + "/messages",
          "GET",
        )
      ).status,
      404,
    );

    // Optimistic lock mismatch on PATCH /api/channels/:id -> 409
    assert.equal(
      (
        await request(tenantA, "channels/" + chA.channel.id, "PATCH", {
          version: 99,
          status: "disabled",
        })
      ).status,
      409,
    );

    // Disable channel -> existing session immediately revoked (401)
    const disabled = ok(
      await request(tenantA, "channels/" + chA.channel.id, "PATCH", {
        version: chA.channel.version,
        status: "disabled",
      }),
    );
    assert.equal(disabled.channel.status, "disabled");
    assert.equal(disabled.channel.version, 2);

    assert.equal(
      (await request(tenantA, "channel-portal", "GET", undefined, tokenA)).status,
      401,
    );
    assert.equal(
      (await loginSlug(tenantA, "13800131111", "TenantAChan9Z!2026")).status,
      401,
    );

    // Disabled channel CANNOT be newly bound to a new lead (400)
    assert.equal(
      (
        await request(tenantA, "tools/leads", "POST", {
          name: "停用渠道新线索",
          channel_id: chA.channel.id,
        })
      ).status,
      400,
    );

    // Existing lead bound to disabled channel CAN still be edited on other fields
    const leadADetail = ok(await request(tenantA, "tools/leads/" + leadA.id));
    ok(
      await request(tenantA, "tools/leads/" + leadA.id, "PATCH", {
        version: leadADetail.record.version,
        stage: "contacted",
        note: "继续跟进已有线索",
      }),
    );

    // Re-enable channel -> login works again
    const reenabled = ok(
      await request(tenantA, "channels/" + chA.channel.id, "PATCH", {
        version: disabled.channel.version,
        status: "active",
      }),
    );
    assert.equal(reenabled.channel.status, "active");

    const lA3 = await loginSlug(tenantA, "13800131111", "TenantAChan9Z!2026");
    assert.equal(lA3.status, 200);
    tokenA = lA3.token;
    ok(await request(tenantA, "channel-portal", "GET", undefined, tokenA));

    // Reset password -> immediately revokes active channel session (401)
    const reset = ok(
      await request(
        tenantA,
        "channels/" + chA.channel.id + "/reset-password",
        "POST",
        {},
      ),
    );
    assert.equal(reset.channel_id, chA.channel.id);
    assert.ok(reset.temporary_password);
    assert.equal(
      (await request(tenantA, "channel-portal", "GET", undefined, tokenA)).status,
      401,
    );

    // Channel can log in with the new temporary password and must_change=true
    const lA4 = await loginSlug(tenantA, "13800131111", reset.temporary_password);
    assert.equal(lA4.status, 200);
    assert.equal(lA4.body.must_change, true);
  } finally {
    f.restore();
  }
});

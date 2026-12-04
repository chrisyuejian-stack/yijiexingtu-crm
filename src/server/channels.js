import { repo } from "./repo.js";
import { fail, json, phone, version, randomId, now } from "./core.js";
import {
  encrypt,
  phoneIndex,
  temporaryPassword,
  newPassword,
} from "./crypto.js";
import { publicUser } from "./permissions.js";
import { LEAD_STAGES } from "./tools.js";

const INTERNAL_STAFF_ROLES = ["supervisor", "consultant", "academic", "finance"];
const CHANNEL_STAFF_ROLES = ["supervisor", "consultant", "academic"];

function isChannelOnly(user) {
  return (
    Array.isArray(user?.roles) &&
    user.roles.includes("channel") &&
    !user.roles.some((role) => INTERNAL_STAFF_ROLES.includes(role))
  );
}

function trimmedText(value, label, min, max) {
  if (typeof value !== "string") fail(400, label + "格式不正确");
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max)
    fail(400, label + "格式不正确");
  return trimmed;
}

function channelDto(row) {
  const last4 = row.phone_last4 || "";
  return {
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    contact_name: row.contact_name || "",
    phone: last4 ? "***" + last4 : "",
    phone_last4: last4,
    note: row.note || "",
    status: row.status,
    lead_count: Number(row.lead_count || 0),
    trial_count: Number(row.trial_count || 0),
    enrolled_count: Number(row.enrolled_count || 0),
    message_count: Number(row.message_count || 0),
    version: row.version,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function portalMessageDto(row) {
  return {
    id: row.id,
    author_name: row.author_name,
    body: row.body,
    created_at: row.created_at,
  };
}

function portalLeadDto(row, latestMessage = null, messageCount = 0) {
  const last4 = row.phone_last4 || "";
  const enrolled = Boolean(row.has_student || row.stage === "enrolled");
  const stageLabel = LEAD_STAGES[row.stage] || row.stage;
  return {
    id: row.id,
    name: row.name,
    phone_last4: last4,
    phone: last4 ? "***" + last4 : "",
    direction: row.direction || "",
    stage: row.stage,
    stage_label: stageLabel,
    enrolled,
    status_label: enrolled ? "已签约" : stageLabel,
    trial_at: row.trial_at || null,
    updated_at: row.updated_at,
    latest_message: latestMessage
      ? {
          author_name: latestMessage.author_name,
          body: latestMessage.body,
          created_at: latestMessage.created_at,
        }
      : null,
    message_count: Number(messageCount || 0),
  };
}

export function channelPath(path) {
  return (
    path === "/api/channels" ||
    /^\/api\/channels\/[^/]+(?:\/(?:reset-password|messages))?$/.test(path) ||
    path === "/api/channel-portal" ||
    /^\/api\/channel-portal\/leads\/[^/]+$/.test(path)
  );
}

export function channelScope(user, path, method) {
  if (!isChannelOnly(user)) return;
  const allowed =
    (method === "GET" &&
      (path === "/api/me" ||
        path === "/api/auth/status" ||
        path === "/api/channel-portal" ||
        /^\/api\/channel-portal\/leads\/[^/]+$/.test(path))) ||
    (method === "POST" && (path === "/api/password" || path === "/api/logout"));
  if (!allowed) fail(403, "无权限访问该功能", "PERMISSION_DENIED");
}

// Lead-level and channel-level messages are consistently ordered newest-first (created_at DESC, id DESC).
export async function channelsTenant(
  req,
  env,
  t,
  user,
  policy,
  path,
  url,
  readBody,
) {
  const r = repo(env, t.id);

  if (path === "/api/me" && req.method === "GET" && isChannelOnly(user)) {
    const ch = await r.channelByUserId(user.id);
    if (!ch || ch.status !== "active")
      fail(403, "渠道账号已停用或不存在", "PERMISSION_DENIED");
    const brand = await r.brand();
    return json({
      user: publicUser(user),
      api_base: "/" + t.slug + "/api",
      tenant_slug: t.slug,
      brand: {
        name: brand?.display_name || t.name,
        logo_url: brand?.logo || null,
        primary_color: brand?.theme_color || "#2B4C7E",
      },
      channel: {
        id: ch.id,
        name: ch.name,
        contact_name: ch.contact_name || "",
        status: ch.status,
      },
    });
  }

  if (!channelPath(path)) return undefined;

  // Channel read-only portal endpoints
  if (path === "/api/channel-portal" || path.startsWith("/api/channel-portal/")) {
    if (!isChannelOnly(user))
      fail(403, "无权限访问该功能", "PERMISSION_DENIED");
    if (req.method !== "GET") fail(404, "不存在");
    const ch = await r.channelByUserId(user.id);
    if (!ch || ch.status !== "active")
      fail(403, "渠道账号已停用或不存在", "PERMISSION_DENIED");

    if (path === "/api/channel-portal") {
      const [summary, messages, leads, stats] = await Promise.all([
        r.channelPortalSummary(ch.id),
        r.channelMessages(ch.id, null, 50),
        r.channelPortalLeads(ch.id),
        r.channelPortalLeadMessageStats(ch.id),
      ]);
      const statsMap = new Map(stats.map((row) => [row.lead_id, row]));
      return json({
        channel: {
          id: ch.id,
          name: ch.name,
          contact_name: ch.contact_name || "",
        },
        summary: {
          total: Number(summary?.total || 0),
          trial_count: Number(summary?.trial_count || 0),
          enrolled_count: Number(summary?.enrolled_count || 0),
        },
        messages: messages.map(portalMessageDto),
        leads: leads.map((row) => {
          const stat = statsMap.get(row.id) || null;
          return portalLeadDto(row, stat, stat?.message_count || 0);
        }),
      });
    }

    const leadMatch = /^\/api\/channel-portal\/leads\/([^/]+)$/.exec(path);
    if (leadMatch) {
      const lead = await r.channelPortalLead(ch.id, leadMatch[1]);
      if (!lead) fail(404, "不存在");
      const messages = await r.channelMessages(ch.id, lead.id, 100);
      const totalCount =
        messages.length < 100
          ? messages.length
          : await r.channelPortalLeadMessageCount(ch.id, lead.id);
      return json({
        lead: portalLeadDto(lead, messages[0] || null, totalCount),
        messages: messages.map(portalMessageDto),
      });
    }
    fail(404, "不存在");
  }

  // Staff channel management endpoints
  if (!user.roles.some((role) => CHANNEL_STAFF_ROLES.includes(role)))
    fail(403, "无权限访问该功能", "PERMISSION_DENIED");

  const isSupervisor = user.roles.includes("supervisor");

  if (path === "/api/channels") {
    if (req.method === "GET") {
      const status = url.searchParams.get("status") || "all";
      if (!["all", "active", "disabled"].includes(status))
        fail(400, "状态筛选不正确");
      const rows = await r.listChannels(status);
      return json({ items: rows.map(channelDto) });
    }
    if (req.method === "POST") {
      if (!isSupervisor)
        fail(403, "仅主管可创建外部渠道账号", "PERMISSION_DENIED");
      const d = await readBody(req);
      const name = trimmedText(d.name, "渠道名称", 1, 60);
      const mobile = phone(typeof d.phone === "string" ? d.phone.trim() : d.phone);
      const contactName =
        d.contact_name === undefined || d.contact_name === null
          ? ""
          : trimmedText(d.contact_name, "联系人", 0, 40);
      const note =
        d.note === undefined || d.note === null
          ? ""
          : typeof d.note === "string" && d.note.length <= 500
            ? d.note
            : fail(400, "备注格式不正确");

      const phoneHmac = await phoneIndex(env, t.id, mobile);
      if (await r.userByPhoneAny(phoneHmac))
        fail(409, "该手机号已注册账号", "CONFLICT");

      const pw = temporaryPassword();
      const [pass, phoneEnc] = await Promise.all([
        newPassword(env, pw),
        encrypt(env, mobile, t.id + ":phone"),
      ]);
      const last4 = mobile.slice(-4);
      const userId = randomId("usr");
      const channelId = randomId("chn");
      const ts = now();

      await r.createChannel(
        {
          id: userId,
          name,
          phone_hmac: phoneHmac,
          phone_enc: phoneEnc,
          phone_last4: last4,
          salt: pass.salt,
          digest: pass.digest,
        },
        {
          id: channelId,
          name,
          contact_name: contactName,
          phone_enc: phoneEnc,
          phone_last4: last4,
          note,
          created_at: ts,
        },
        user,
      );

      return json(
        {
          channel: channelDto({
            id: channelId,
            user_id: userId,
            name,
            contact_name: contactName,
            phone_last4: last4,
            note,
            status: "active",
            lead_count: 0,
            trial_count: 0,
            enrolled_count: 0,
            message_count: 0,
            version: 1,
            created_at: ts,
            updated_at: ts,
          }),
          account: {
            id: userId,
            phone: "***" + last4,
            roles: ["channel"],
          },
          temporary_password: pw,
        },
        201,
      );
    }
    fail(404, "不存在");
  }

  const m = /^\/api\/channels\/([^/]+)(?:\/(reset-password|messages))?$/.exec(
    path,
  );
  if (!m) fail(404, "不存在");
  const [, channelId, action] = m;

  if (!action && req.method === "PATCH") {
    if (!isSupervisor)
      fail(403, "仅主管可修改外部渠道", "PERMISSION_DENIED");
    const d = await readBody(req);
    const existing = await r.channelById(channelId);
    if (!existing) fail(404, "不存在");
    const expectedVersion = version(d.version);
    if (expectedVersion !== existing.version)
      fail(409, "记录已变更，请刷新", "CONFLICT");

    const name =
      d.name === undefined
        ? existing.name
        : trimmedText(d.name, "渠道名称", 1, 60);
    const contactName =
      d.contact_name === undefined
        ? existing.contact_name
        : d.contact_name === null
          ? ""
          : trimmedText(d.contact_name, "联系人", 0, 40);
    const note =
      d.note === undefined
        ? existing.note
        : d.note === null
          ? ""
          : typeof d.note === "string" && d.note.length <= 500
            ? d.note
            : fail(400, "备注格式不正确");
    const status = d.status === undefined ? existing.status : d.status;
    if (!["active", "disabled"].includes(status))
      fail(400, "渠道状态不正确");

    await r.updateChannel(
      existing,
      { name, contact_name: contactName, note, status },
      expectedVersion,
      user,
    );
    const updated = await r.channelWithStats(channelId);
    return json({ channel: channelDto(updated) });
  }

  if (action === "reset-password" && req.method === "POST") {
    if (!isSupervisor)
      fail(403, "仅主管可重置渠道密码", "PERMISSION_DENIED");
    await readBody(req);
    const ch = await r.channelById(channelId);
    if (!ch) fail(404, "不存在");
    const pw = temporaryPassword();
    await r.resetChannelPassword(ch, await newPassword(env, pw), user);
    return json({ channel_id: ch.id, temporary_password: pw });
  }

  if (action === "messages") {
    const ch = await r.channelById(channelId);
    if (!ch) fail(404, "不存在");
    if (req.method === "GET") {
      const leadId = url.searchParams.get("lead_id");
      if (leadId === "all") {
        return json({ items: await r.channelMessages(ch.id, "all", 100) });
      }
      if (leadId) {
        const lead = await r.businessGet("leads", leadId);
        if (!lead) fail(404, "不存在");
        return json({ items: await r.channelMessages(ch.id, lead.id, 100) });
      }
      return json({ items: await r.channelMessages(ch.id, null, 100) });
    }
    if (req.method === "POST") {
      const d = await readBody(req);
      const msgBody = trimmedText(d.body, "留言内容", 1, 2000);
      let leadId = null;
      if (d.lead_id !== undefined && d.lead_id !== null && d.lead_id !== "") {
        if (typeof d.lead_id !== "string") fail(400, "线索格式不正确");
        const lead = await r.businessGet("leads", d.lead_id);
        if (!lead) fail(404, "线索不存在");
        if (lead.channel_id !== ch.id) fail(400, "该线索不属于此渠道");
        leadId = lead.id;
      }
      const message = {
        id: randomId("cmsg"),
        channel_id: ch.id,
        lead_id: leadId,
        author_id: user.id,
        author_name: user.name,
        body: msgBody,
        created_at: now(),
      };
      await r.createChannelMessage(message, user);
      return json({ message }, 201);
    }
  }

  fail(404, "不存在");
}

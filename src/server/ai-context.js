import {inlineText} from './content-inline.js';
import { defaultNickname } from "./student-nickname.js";

import { fail } from "./core.js";

import { contentDto, sources, text, invalid, blockText, list, object, momentsCardTemplates } from "./content-document.js";

export function contentChannel(type) {
    const channels = {
        article: {guidance:"公众号专栏：有观点的标题、导语、分节正文与结尾行动引导，兼顾专业性与可读性。", sections:["导语", "专栏正文", "行动引导"]},
        moments: {guidance:"朋友圈：前 3 行用不折叠的短句钩子吸引阅读，正文精炼自然，附九宫格配图建议与轻量行动号召。", sections:["前3行钩子", "正文", "九宫格配图建议", "行动号召"]},
        xhs: {guidance:"小红书：3:4 封面标题，分条种草干货、可操作建议与 #话题标签，避免空泛硬广。", sections:["3:4封面标题", "分条种草干货", "#话题标签"]},
        poster: {guidance:"9:16 视觉招生海报：吸睛主标题 + 导语副标 + 3–4 条精炼核心卖点 + 行动号召。文字短而有层次，为封面图和二维码留出空间。", sections:["主标题", "导语副标", "核心卖点", "行动号召"]},
        event_invite: {guidance:"仪式感活动邀请函：邀请标题与导语、活动时间、场馆地址、活动流程表与席位预约引导。缺失具体信息使用【待填：……】。", sections:["邀请导语", "时间与场馆", "活动流程表", "席位预约"]},
        poster_text: {guidance:"兼容历史海报文案：精炼标题、核心亮点与行动号召。", sections:[]},
        group_notice: {guidance:"兼容历史家长群通知：清楚说明事项、时间、准备要求与反馈方式。", sections:[]}
    };
    if (!Object.hasOwn(channels,type)) return null;
    const slots = {
        article:["lead","body",...Array.from({length:12},(_,i)=>"body:"+(i+1)),"cta"],
        group_notice:["lead","body",...Array.from({length:12},(_,i)=>"body:"+(i+1)),"cta"],
        moments:["caption",...Array.from({length:9},(_,i)=>"card:"+i)],
        xhs:["cover",...Array.from({length:8},(_,i)=>"slide:"+i),"caption"],
        poster:["title","kicker","points","cta"],poster_text:["title","kicker","points","cta"],
        event_invite:["invite","when_where","agenda","rsvp"]
    };
    return {...channels[type],slots:slots[type]};
}

export function contentSlot(type, candidate, title = "", index = 0, key = "") {
    const slots = contentChannel(type)?.slots || [];
    if (slots.includes(candidate)) return candidate;
    if (slots.includes(key)) return key;
    if (["article","group_notice"].includes(type)) {
        if (/导语|开场|引言|缘起/.test(title)) return "lead";
        if (/行动|报名|预约|结尾|联系/.test(title)) return "cta";
        if (/正文|主体|通知事项/.test(title)) return "body";
        return index === 0 ? "lead" : index === 1 ? "body" : "body:"+Math.min(index-1,12);
    }
    if (type === "moments") {
        if (/配文|钩子|前.?3.?行|行动号召/.test(title)) return "caption";
        return index === 0 ? "caption" : "card:"+Math.min(index-1,8);
    }
    if (type === "xhs") {
        if (/配文|话题|标签/.test(title)) return "caption";
        if (/封面|主标题/.test(title)) return "cover";
        return index === 0 ? "cover" : "slide:"+Math.min(index-1,7);
    }
    if (["poster","poster_text"].includes(type)) {
        if (/副标|副标题|导语/.test(title)) return "kicker";
        if (/卖点|亮点|清单|优势/.test(title)) return "points";
        if (/行动|扫码|预约|报名/.test(title)) return "cta";
        if (/标题/.test(title)) return "title";
    }
    if (type === "event_invite") {
        if (/流程|节目/.test(title)) return "agenda";
        if (/时间|场馆|地点/.test(title)) return "when_where";
        if (/席位|预约|报名/.test(title)) return "rsvp";
        if (/邀请|导语/.test(title)) return "invite";
    }
    return slots[Math.min(index,slots.length-1)];
}

function requestOutline(value, type) {
    const out = list(value,"outline",30).map((raw,i)=>{
        const s=object(raw,"outline["+i+"]"),key=text(s.key,"outline.key",100,false),title=text(s.title,"outline.title",200);
        if(s.slot!==undefined)text(s.slot,"outline.slot",40);
        return {key,slot:contentSlot(type,s.slot,title,i,key),title,points:list(s.points??[],"outline.points",20).map(x=>text(x,"outline.points",500))};
    });
    if(new Set(out.map(x=>x.key)).size!==out.length)invalid("大纲编号不能重复","outline");
    return out;
}

export function privateSafe(value, student = null) {
    if (Array.isArray(value)) return value.map(x => privateSafe(x, student));
    if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).filter(([k]) => !/(phone|password|secret|token|phone_enc|parent_consent)/i.test(k)).map(([k, v]) => [ k, privateSafe(v, student) ]));
    if (typeof value === "string") {
        let v = value.replace(/(?:\+?86[- ]?)?1[3-9]\d{9}/g, "[手机号已隐去]").replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[邮箱已隐去]");
        if (student?.name && student.name !== student.nickname) v = v.replaceAll(student.name, student.nickname || "同学");
        return v;
    }
    return value;
}

export function contentSafe(value, ctx = {}) {
    const phones=ctx.publicPhones||[],names=ctx.privateNames||[];
    if(Array.isArray(value))return value.map(x=>contentSafe(x,ctx));
    if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).filter(([k,v])=>!/(password|secret|token|parent_consent)/i.test(k)&&(!/phone/i.test(k)||typeof v==='string'&&phones.some(p=>v.includes(p)))).map(([k,v])=>[k,contentSafe(v,ctx)]));
    if(typeof value==='string'){
        let s=value;phones.forEach((p,i)=>s=s.replaceAll(p,'【公开热线'+i+'】'));
        s=privateSafe(s);for(const name of names)if(name?.length>1)s=s.replaceAll(name,'同学');
        phones.forEach((p,i)=>s=s.replaceAll('【公开热线'+i+'】',p));return s;
    }
    return value;
}

function references(value, prefix, out) {
    if (Array.isArray(value)) value.forEach((v, i) => references(v, prefix + "." + i, out)); else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) references(v, prefix ? prefix + "." + k : k, out); else if (value !== null && value !== undefined && String(value) !== "") out[prefix] = String(value);
}

export async function aiContext(r, tool, action, input, user, policy) {
    const ctx = {
        tool: tool,
        action: action,
        instruction: text(input.instruction ?? "", "instruction", 1e4),
        target: {},
        refs: {},
        warnings: []
    };
    if (tool === "plan") {
        const id = text(input.plan_id, "plan_id", 100, false), row = await r.planGet(id);
        if (!row) fail(404, "不存在", "not_found");
        const parsed=JSON.parse(row.doc_json);if(parsed.doc_version===2)fail(409,'请使用新版方案AI接口','doc_version_conflict');
        const doc = parsed, catalog = await r.aiCatalog(row.student_id, row.source_lead_id), student = catalog.student || (catalog.lead ? {
            name: catalog.lead.name,
            nickname: defaultNickname(catalog.lead.name)
        } : JSON.parse((await r.planContext(row.context_id)).doc_json).student);
        ctx.instruction = privateSafe(ctx.instruction, student);
        const pasted=text(input.consult??'', 'consult', 20000);
        const followups=catalog.lead?await r.planLeadFollowups(catalog.lead.id):[];
        const consult = [pasted,...catalog.lead?[catalog.lead.note,...followups.map(x=>x.content)]:[]].filter(Boolean).join('\n');
        ctx.row = row;
        ctx.doc = doc;
        ctx.catalog = catalog;
        ctx.elements = await r.planElements(row.id);
        ctx.target = {
            plan_id: row.id
        };
        ctx.consult = privateSafe(consult, student);
        ctx.refs.consult = ctx.consult;
        const settings = catalog.settings;
        for (const [key, data] of Object.entries(settings)) references(data, key, ctx.refs);
        for (const course of catalog.courses) references({
            ...JSON.parse(course.doc_json),
            pricing: {
                ...JSON.parse(course.doc_json).pricing,
                amount: course.price_cents === null ? null : course.price_cents / 100
            }
        }, "course:" + course.id, ctx.refs);
        const modelDoc = {
            title: doc.title,
            meta: {
                start_month: doc.meta.start_month,
                target: doc.meta.target,
                budget_cap: doc.meta.budget_cap_cents === null ? null : doc.meta.budget_cap_cents / 100
            },
            modules: doc.modules
        };
        ctx.public = {
            plan: modelDoc,
            student: {
                nickname: student?.nickname || "同学",
                age: student?.birth_year ? (new Date).getUTCFullYear() - student.birth_year : null,
                grade: student?.grade || catalog.lead?.grade || "",
                subject: doc.subject,
                level: doc.modules.assessment.text
            },
            consult: ctx.consult,
            courses: catalog.courses.filter(x => x.active).map(x => ({
                id: x.id,
                ...JSON.parse(x.doc_json),
                price_cents: x.price_cents
            })),
            stage_types: catalog.stages.filter(x => x.active).map(x => ({
                id: x.id,
                ...JSON.parse(x.doc_json)
            })),
            rules: settings.course_rules || {
                items: []
            }
        };
        ctx.public = privateSafe(ctx.public, student);
        ctx.refs = privateSafe(ctx.refs, student);
    } else if (tool === "content") {
        ctx.tone = input.tone ?? 'balanced';
        if(!['formal','balanced','lively','playful'].includes(ctx.tone))invalid('语气不正确','tone');
        if(input.references!==undefined&&(typeof input.references!=='string'||input.references.length>8000))invalid('参考素材必须为不超过8000字的字符串','references');
        ctx.userReferences=input.references??'';
        const id = text(input.content_id, "content_id", 100, false), row = await r.contentGet(id);
        if (!row) fail(404, "不存在", "not_found");
        ctx.row = row;
        ctx.doc = {...JSON.parse(row.doc_json),article:contentDto(row).article};
        ctx.textFormat=input.text_format??ctx.doc.text_format??'plain';if(!['plain','inline_v1'].includes(ctx.textFormat))invalid('正文格式不正确','text_format');
        ctx.selection = sources(input.sources ?? ctx.doc.sources);
        const data = await r.contentSources(ctx.selection);
        if (data.courses.length !== ctx.selection.course_ids.length) fail(404, "不存在", "not_found");
        ctx.data = data;
        ctx.target = {
            content_id: row.id
        };
        const courses = data.courses.map(x => {
            const d = {
                id: x.id,
                ...JSON.parse(x.doc_json)
            };
            if (ctx.selection.prices) d.pricing = d.pricing ? {
                ...d.pricing,
                amount: x.price_cents === null ? null : x.price_cents / 100
            } : null; else delete d.pricing;
            return d;
        });
        const profile = ctx.selection.profile ? data.profile : {};
        references(profile, "profile", ctx.refs);
        for (const c of courses) references(c, "course:" + c.id, ctx.refs);
        for (const image of data.gallery) references({
            tags: JSON.parse(image.tags_json),
            width: image.width,
            height: image.height
        }, "gallery:" + image.id, ctx.refs);
        const catalog = await r.aiCatalog();
        ctx.flagFacts = {profile:data.profile, courses:catalog.courses, selectedCourses:data.courses, teachers:(data.profile.teachers||[]).map(x=>x.name).filter(Boolean)};
        ctx.publicPhones=[...new Set([data.profile.contact_phone,ctx.doc.article?.contact_phone].filter(x=>typeof x==='string'&&x.trim()).flatMap(x=>[x,...x.match(/1[3-9]\d{9}/g)||[]]))];
        ctx.public = {
            text_format:ctx.textFormat,
            type: ctx.doc.type,
            channel: contentChannel(ctx.doc.type),
            subject: ctx.doc.subject,
            scene: ctx.doc.scene,
            title: ctx.doc.title,
            brief: ctx.doc.brief,
            blocks: ctx.doc.blocks,
            profile: profile,
            courses: courses,
            images: data.gallery.map(x => ({
                id: x.id,
                tags: JSON.parse(x.tags_json),
                width: x.width,
                height: x.height
            })),
            content_types: catalog.subjects.find(x => x.key === ctx.doc.subject)?.content_types || [],
            calendar: catalog.settings.calendar?.items || [],
            sources: ctx.selection
        };
        ctx.public.article_meta=Object.fromEntries(['column','event_time','address','contact_name','contact_phone','publish_date'].filter(k=>ctx.doc.article?.[k]!==undefined).map(k=>[k,ctx.doc.article[k]]));
        const privateFacts=await r.contentFlagFacts(JSON.stringify(ctx.public)+ctx.instruction+ctx.userReferences);
        ctx.privateNames=privateFacts.students.filter(x=>!ctx.flagFacts.teachers.includes(x));
        if (action === "moments-cards") {
            const slots = input.slots === undefined ? ["cover","checklist","photo_caption","quote","metric","qr_end"].map(tpl=>({tpl})) : list(input.slots,"slots",9);
            if (!slots.length) invalid("请选择1到9个卡片模板","slots");
            ctx.public.slots = slots.map((raw,i)=>{
                const slot = object(raw,"slots["+i+"]");
                if (!momentsCardTemplates.includes(slot.tpl)) invalid("卡片模板不正确","slots["+i+"].tpl");
                return {tpl:slot.tpl};
            });
            ctx.public = contentSafe(ctx.public,ctx);
            ctx.refs = contentSafe(ctx.refs,ctx);
            ctx.instruction = contentSafe(ctx.instruction,ctx);
            ctx.userReferences = contentSafe(ctx.userReferences,ctx);
        }
        if (action === "rewrite") {
            if (!Number.isInteger(input.block_index) || input.block_index < 0 || input.block_index >= ctx.doc.blocks.length) invalid("请选择本内容中的块", "block_index");
            if (![ "polish", "shorten", "expand", "table", "list", "warmer", "professional", "custom" ].includes(input.mode)) invalid("改写方式不正确", "mode");
            ctx.instruction = text(input.instruction ?? "", "instruction", 500, input.mode !== "custom");
            ctx.target.block_index = input.block_index;
            ctx.public.selected_text = ctx.textFormat==='inline_v1'?inlineText(input.text ?? blockText(ctx.doc.blocks[input.block_index]),"text",20000):text(input.text ?? blockText(ctx.doc.blocks[input.block_index]), "text", 2e4);
            ctx.public.mode = input.mode;
        }
        if (action === "section") {
            ctx.target.section_key = text(input.section_key, "section_key", 100, false);
            ctx.public.section_key = ctx.target.section_key;
        }
        if (["section","draft"].includes(action)) {
            if(input.outline!==undefined)ctx.public.outline=requestOutline(input.outline,ctx.doc.type);
            if(input.tpl!==undefined&&!momentsCardTemplates.includes(input.tpl))invalid("卡片模板不正确","tpl");
            if(input.tpl!==undefined)ctx.public.tpl=input.tpl;
            if(action==="section") {
                const outline=ctx.public.outline||[],i=Math.max(0,outline.findIndex(x=>x.key===ctx.target.section_key)),selected=outline.find(x=>x.key===ctx.target.section_key);
                ctx.public.section_title=text(input.section_title??selected?.title??"","section_title",200);
                ctx.public.section_points=list(input.section_points??selected?.points??[],"section_points",20).map(x=>text(x,"section_points",500));
                if(input.slot!==undefined&&(!ctx.public.channel.slots.includes(text(input.slot,"slot",40,false))))invalid("槽位不属于当前渠道","slot");
                ctx.target.slot=contentSlot(ctx.doc.type,input.slot??selected?.slot,ctx.public.section_title,i,ctx.target.section_key);
                ctx.public.slot=ctx.target.slot;
            } else {
                const defaults=ctx.public.channel.slots.filter(x=>!/^body:\d+$/.test(x));
                const requested=input.slots??(ctx.public.outline?.length?ctx.public.outline.filter((s,i,a)=>a.findIndex(x=>x.slot===s.slot)===i):defaults);
                ctx.public.slots=list(requested,"slots",30).map((raw,i)=>{
                    const s=typeof raw==="string"?{slot:raw}:object(raw,"slots["+i+"]"),slot=text(s.slot,"slots.slot",40,false);
                    if(!ctx.public.channel.slots.includes(slot))invalid("槽位不属于当前渠道","slots.slot");
                    if(s.tpl!==undefined&&!momentsCardTemplates.includes(s.tpl))invalid("卡片模板不正确","slots.tpl");
                    const section=ctx.public.outline?.find(x=>x.slot===slot);
                    return {slot,key:text(s.key??section?.key??slot,"slots.key",100,false),title:text(s.title??section?.title??slot,"slots.title",200),...(s.tpl?{tpl:s.tpl}:{})};
                });
                if(!ctx.public.slots.length||new Set(ctx.public.slots.map(x=>x.slot)).size!==ctx.public.slots.length||new Set(ctx.public.slots.map(x=>x.key)).size!==ctx.public.slots.length)invalid("槽位不能为空或重复","slots");
            }
            ctx.public=contentSafe(ctx.public,ctx);ctx.refs=contentSafe(ctx.refs,ctx);ctx.instruction=contentSafe(ctx.instruction,ctx);ctx.userReferences=contentSafe(ctx.userReferences,ctx);
        }
        // Content sources contain no student records; selected institutional contact details are public business facts.
        ctx.public = contentSafe(ctx.public,ctx);
        ctx.refs = contentSafe(ctx.refs,ctx);
        ctx.instruction=contentSafe(ctx.instruction,ctx);ctx.userReferences=contentSafe(ctx.userReferences,ctx);
    } else {
        ctx.catalog = await r.aiCatalog();
        ctx.public = {
            instruction: ctx.instruction,
            courses: ctx.catalog.courses.map(x => ({
                id: x.id,
                version: x.version,
                ...JSON.parse(x.doc_json),
                price_cents: x.price_cents
            })),
            stages: ctx.catalog.stages.map(x => ({
                id: x.id,
                version: x.version,
                ...JSON.parse(x.doc_json)
            })),
            settings: ctx.catalog.settings,
            report_classes: ctx.catalog.report_classes.map(x => ({
                id: x.id,
                version: x.version,
                ...JSON.parse(x.doc_json)
            }))
        };
        for (const [key, data] of Object.entries(ctx.catalog.settings)) references(data, key, ctx.refs);
        ctx.public = privateSafe(ctx.public);
        ctx.refs = privateSafe(ctx.refs);
    }
    return ctx;
}

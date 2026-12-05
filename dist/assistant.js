import { actorFor, recommendations, verifiedHours, commitmentConflicts } from "./domain.js";
import { reputationPoints, quests, schoolTeam } from "./game.js";
import { escapeHTML as x } from "./community.js";

export function interpretRequest(state, input) {
  const text = input.toLowerCase().trim(), user = actorFor(state);
  if (user?.role !== "student") return {text:"Sign in with a student account to get matches or manage signups."};
  const matches = recommendations(state,user);
  if (/\b(reputation|points?|scor(e|ing))\b/.test(text)) {
    return {text:`You have ${reputationPoints(state,user.id)} reputation points. Earn 10 for a verified shift the organizer confirms, 2 for marking ready beforehand, and 3 for confirmed tasks. An admin-confirmed unexcused absence deducts 5. Hours and email opens earn no points. See Progress for your history.`};
  }
  if (/\b(quests?|badges?|achievements?)\b/.test(text)) {
    return {text:`Your quests: ${quests(state,user.id).map(q=>`${q.title}: ${Math.min(q.current,q.target)} / ${q.target}${q.complete?' (badge earned)':''}`).join('; ')}. Badges add no reputation points.`};
  }
  if (/\b(team|school goal)\b/.test(text)) {
    const team=schoolTeam(state,user.id);
    return {text:`${team.school} team · ${team.hours.toFixed(2)} / ${team.goal} verified hours this week (${team.start} to ${team.end}). ${team.optedIn?'You are participating.':'You can opt in from your profile.'}`};
  }
  if (/\b(check[ -]?in|attendance|code|ready|readiness)\b/.test(text)) {
    return {text:"Mark ready on the event page before your approved shift. At the shift, enter the organizer’s six-digit code. It expires after 10 demo minutes or at shift end. After five failed attempts, ask staff to check you in. A shared code cannot prove attendance. Staff check you out and verify pending hours. I cannot generate a code."};
  }
  if (/\b(hours?|goal|remaining)\b/.test(text)) {
    const hours=verifiedHours(state,user.id), pending=state.hours.filter(h=>h.studentId===user.id&&h.status==="pending").reduce((n,h)=>n+Number(h.hours),0);
    return {text:`${Math.max(0,user.requirementGoal-hours).toFixed(2)} hours remaining. ${hours.toFixed(2)} of ${user.requirementGoal} verified. ${pending.toFixed(2)} pending.`};
  }
  if (/\b(cancel|withdraw|leave)\b/.test(text)) {
    const registrations=state.signups.filter(r=>r.studentId===user.id&&["approved","pending","waitlist","offered"].includes(r.status));
    return {text:registrations.length?"Choose a signup to cancel.":"No active signups to cancel.", registrations};
  }
  if (/\b(conflict|conflicts|overlap|overlaps)\b/.test(text)) {
    const existing=commitmentConflicts(state,user.id);
    if(existing.length) return {text:`Your existing commitments conflict: ${existing.join(". ")}. Review the changed event details or ask to cancel a signup.`};
    const blocked=matches.filter(m=>m.blocked.includes("overlaps"));
    return {text:blocked.length?"These shifts overlap an existing signup or offer.":"No upcoming shifts overlap your commitments.", matches:blocked.slice(0,4)};
  }
  if (/\b(why|explain|recommend|recommendations|match|matches|find|shifts?|volunteer|signup|join)\b|sign\s*up/.test(text)) {
    const keyword=text.includes("saturday")?"saturday":text.includes("sunday")?"sunday":null;
    const eligible=matches.filter(m=>!m.blocked && (!keyword || new Date(m.event.date+"T12:00:00").toLocaleDateString("en-US",{weekday:"long"}).toLowerCase()===keyword));
    return {text:eligible.length?"Matches by interest, location and availability.":"No eligible shifts. Check your availability and shift requirements.", matches:eligible.slice(0,4)};
  }
  return {text:"I cannot do that here. Try “Find shifts,” “Hours remaining” or “Cancel a signup.”"};
}

export function installAssistant({getState, runAction}) {
  const drawer=document.createElement("dialog");
  drawer.className="assistant-drawer"; drawer.setAttribute("aria-labelledby","assistant-title");
  const prompts = labels => labels.map(label =>
    `<button type="button" data-prompt="${label}">${label}</button>`).join("");
  drawer.innerHTML=`<header><div><h2 id="assistant-title">Demo assistant</h2></div><button class="icon-button" type="button" data-close-assistant aria-label="Close demo assistant">×</button></header><p class="assistant-disclosure">Scripted replies using local demo records.</p><div class="assistant-log" role="log" aria-label="Conversation" aria-live="polite"></div><div class="assistant-suggestions">${prompts(["Find shifts","Check conflicts","Hours remaining"])}<details><summary>More prompts</summary>${prompts(["Explain matches","My reputation","My quests","School team","How to check in","Cancel a signup"])}</details></div><form class="assistant-input"><label for="assistant-input">Ask about your service</label><div><input id="assistant-input" autocomplete="off" maxlength="300" required><button class="button button-primary" type="submit">Send</button></div></form>`;
  document.body.append(drawer);
  const log=drawer.querySelector(".assistant-log"), input=drawer.querySelector("input");
  let proposal=null, opener=null, persona=null;
  const append=(html, mine=false)=>{const node=document.createElement("section");node.className=`assistant-message ${mine?"from-you":""}`;node.innerHTML=html;log.append(node);node.scrollIntoView({block:"nearest"});};
  function answer(text) {
    proposal=null; log.querySelectorAll("[data-confirm-proposal]").forEach(b=>b.disabled=true);
    append(`<strong class="sr-only">You</strong><p>${x(text)}</p>`,true);
    const response=interpretRequest(getState(),text);
    append(`<p>${x(response.text)}</p>${(response.matches||[]).map(m=>`<article class="assistant-match"><a href="#/event/${m.event.id}" data-assistant-link><strong>${x(m.event.title)}</strong></a><span>${x(m.event.date)} · ${x(m.shift.name)} · ${m.shift.start}–${m.shift.end}</span>${m.reasons.length?`<p>${m.reasons.map(x).join(". ")}</p>`:""}${m.blocked?`<p>${x(m.blocked)}</p>`:`<button class="button button-light" type="button" data-propose-signup="${m.event.id}" data-shift="${m.shift.id}">${m.full?"Review waitlist request":"Review signup"}</button>`}</article>`).join("")}${(response.registrations||[]).map(r=>`<button class="button button-light cancel-choice" type="button" data-propose-cancel="${r.id}">${x(getState().events.find(e=>e.id===r.eventId)?.title)} · ${x(getState().events.find(e=>e.id===r.eventId)?.shifts.find(s=>s.id===r.shiftId)?.name)}</button>`).join("")}`);
    input.value=""; input.focus();
  }
  document.addEventListener("click",event=>{
    if (!event.target.closest("[data-assistant-open]")) return;
    opener=event.target.closest("button");
    const next=actorFor(getState())?.id;
    if (persona!==next) {log.replaceChildren();proposal=null;persona=next;}
    drawer.showModal();input.focus();
  });
  drawer.addEventListener("close",()=>{
    proposal=null;
    const target=opener?.isConnected && !opener.closest("details:not([open])") && opener.getClientRects().length ? opener : document.querySelector(".workspace-menu > summary");
    target?.focus();
  });
  drawer.addEventListener("keydown",event=>{
    if(event.key!=="Tab")return;
    const controls=[...drawer.querySelectorAll('a[href],button:not([disabled]),summary,input:not([disabled]),[tabindex="0"]')].filter(node=>node.getClientRects().length);
    const first=controls[0],last=controls.at(-1);
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  });
  drawer.addEventListener("click",event=>{
    const button=event.target.closest("button,a");if(!button)return;
    if(button.hasAttribute("data-close-assistant")||button.hasAttribute("data-assistant-link")){drawer.close();return;}
    if(button.dataset.prompt){answer(button.dataset.prompt);return;}
    if(button.dataset.proposeSignup||button.dataset.proposeCancel){
      const state=getState(),actor=actorFor(state);
      let copy;
      if(button.dataset.proposeSignup){
        const e=state.events.find(e=>e.id===button.dataset.proposeSignup),sh=e?.shifts.find(s=>s.id===button.dataset.shift);
        if(!sh)return;
        const expectedStatus=sh.filled>=sh.capacity?"waitlist":e.approvalMode==="automatic"?"approved":"pending";
        proposal={type:"signup",eventId:e.id,shiftId:sh.id,expectedStatus,actorId:actor.id};
        copy=`${e.title} · ${sh.name} · ${e.date}, ${sh.start}–${sh.end}. ${({approved:'Your spot will be reserved.',pending:'The organizer will review your request.',waitlist:'You’ll join the waitlist.'})[expectedStatus]}`;
      }else{
        const r=state.signups.find(r=>r.id===button.dataset.proposeCancel);
        if(!r)return;
        proposal={type:"cancel-registration",signupId:r.id,actorId:actor.id};
        const eventRecord=state.events.find(e=>e.id===r.eventId);
        const shift=eventRecord?.shifts.find(sh=>sh.id===r.shiftId);
        copy=`${eventRecord?.title||"Signup"} · ${shift?.name||"Shift"}. Your place may go to another volunteer.`;
      }
      log.querySelectorAll("[data-confirm-proposal]").forEach(b=>b.disabled=true);
      append(`<h3>${proposal.type==="signup"?"Review signup":"Cancel signup?"}</h3><p>${x(copy)}</p><div class="dialog-actions"><button class="button button-light" type="button" data-dismiss-proposal>Go back</button><button class="button button-primary" type="button" data-confirm-proposal>Confirm ${proposal.type==="signup"?"signup":"cancellation"}</button></div>`);
      log.lastElementChild.querySelector("button").focus();
    }
    if(button.hasAttribute("data-dismiss-proposal")){proposal=null;button.parentElement.querySelectorAll("button").forEach(b=>b.disabled=true);append("<p>No changes made.</p>");input.focus();}
    if(button.hasAttribute("data-confirm-proposal")&&proposal){
      button.parentElement.querySelectorAll("button").forEach(b=>b.disabled=true);const request=proposal;proposal=null;
      const result=runAction(request);
      append(`<p>${x(result.message)}</p>`);input.focus();
    }
  });
  drawer.querySelector("form").addEventListener("submit",event=>{event.preventDefault();if(input.value.trim())answer(input.value.trim());});
}

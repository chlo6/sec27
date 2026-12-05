import { reputationPoints, quests, schoolTeam, leaderboard } from './game.js';
import { verifiedHours, canManage, canReviewHour } from './domain.js';
const x = (v='') => String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const bar = (n,total,label) => `<div class="progress" role="progressbar" aria-label="${x(label)}" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${Math.min(n,total)}"><span style="width:${Math.min(100,n/total*100)}%"></span></div>`;
const head = (title,copy='') => `<div class="page-head"><div><h1>${x(title)}</h1>${copy?`<p>${x(copy)}</p>`:''}</div></div>`;
const student = (s,id) => s.users.find(u=>u.id===id);
const shortTeamDate = new Intl.DateTimeFormat('en-US', {
  month: 'numeric', day: 'numeric', year: '2-digit', timeZone: 'UTC',
});
const badgeArt = {
  'first-step': '<path d="M4 19h5v-4h5v-4h5"/><path d="M13 5h6v6m0-6-6 6"/>',
  'ready-to-help': '<rect x="6" y="5" width="12" height="15" rx="2"/><path d="M9 3v4m6-4v4M9 13l2 2 4-4"/>',
  'cause-explorer': '<circle cx="12" cy="12" r="8"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
  'service-milestone': '<circle cx="12" cy="9" r="5"/><path d="M9 13.5 7 20l5-2 5 2-2-6.5"/><path d="m10.5 9 1 1 2-2"/>',
};

export function questCards(s,id,compact=false) {
  const cards = quests(s,id).map(badge => {
    const current = Math.min(badge.current, badge.target);
    const progress = Math.round(100 * current / badge.target);
    return `<article class="quest badge-${x(badge.id)}${badge.complete ? ' earned' : ''}">
      <div class="quest-summary" tabindex="0" aria-describedby="badge-description-${x(badge.id)}">
        <span class="quest-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${badgeArt[badge.id]}</svg></span>
        <span class="quest-copy">
          <span class="quest-title">${x(badge.title)}</span>
          <span class="quest-status">${badge.complete ? 'Earned' : 'In progress'} <span aria-hidden="true">·</span> ${current} / ${badge.target}</span>
          <span class="quest-meter" aria-hidden="true"><span style="width:${progress}%"></span></span>
        </span>
      </div>
      <p class="quest-description" id="badge-description-${x(badge.id)}">${x(badge.description)}</p>
    </article>`;
  });
  return `<div class="quest-list${compact ? ' compact' : ''}">${cards.join('')}</div>`;
}
export function teamCard(s,id) {
  const team = schoolTeam(s,id);
  const date = value => `<time datetime="${x(value)}">${shortTeamDate.format(new Date(`${value}T12:00:00Z`))}</time>`;
  return `<article class="card school-goal">
    <div class="team-goal-heading">
      <div><h2>${x(team.school)} team</h2>
        <p class="team-goal-meta"><span>${date(team.start)} to ${date(team.end)}</span><span>${team.members} ${team.members === 1 ? 'member' : 'members'}</span></p>
      </div>
      <a class="button button-light" href="#/profile">${team.optedIn ? 'Team settings' : 'Join team'}</a>
    </div>
    <div class="goal-number"><strong>${team.hours}</strong><span>/ ${team.goal} verified hours</span></div>
    ${bar(team.hours,team.goal,'School weekly service goal')}
  </article>`;
}
export function progressSnapshot(s,id) {
  return `<article class="card"><div class="card-head"><h2>Personal badges</h2><a href="#/progress">Progress →</a></div>${questCards(s,id,true)}</article>${teamCard(s,id)}`;
}
export function rulesPanel() {
  return `<details class="card scoring-rules"><summary>How reputation works</summary>
    <p>Hours measure verified service time. Points reflect reliability, contribution and how often you volunteer.</p>
    <div class="point-rules"><div><strong>+10</strong><span>Organizer confirms a verified shift</span></div><div><strong>+2</strong><span>Marked ready before that shift</span></div><div><strong>+3</strong><span>Organizer confirms agreed tasks</span></div><div><strong>−5</strong><span>Admin confirms an unexcused absence</span></div></div>
    <p>Earn up to 15 points per shift. Cancellations and excused absences carry no penalty. Everyone can apply for shifts at any score.</p>
    <p>Corrections update points and badges. Your public score stops at zero. Your private history includes every adjustment.</p></details>`;
}
export function progressView(s,id) {
  const u=student(s,id),hours=verifiedHours(s,id),ledger=(s.reputation||[]).filter(r=>r.studentId===id).slice().reverse();
  return `${head('Progress')}<section class="game-metrics"><article class="card hours-card"><h2>Verified service</h2><div class="goal-number"><strong>${hours.toFixed(2)}</strong><span>/ ${u.requirementGoal} hours</span></div>${bar(hours,u.requirementGoal,'Verified hours goal')}<a href="#/hours">Time cards →</a></article><article class="card reputation-card"><h2>Reputation</h2><div class="goal-number"><strong>${reputationPoints(s,id)}</strong><span>points</span></div><a href="#/leaderboard">School leaderboard →</a></article></section><section class="game-progress-layout"><article class="card"><h2>Personal badges</h2>${questCards(s,id)}</article>${teamCard(s,id)}</section><article class="card game-section progress-record"><h2>Private point history</h2>${ledger.length?`<div class="table-wrap"><table class="data-table"><thead><tr><th>Change</th><th>Reason</th><th>Shift</th><th>Recorded</th></tr></thead><tbody>${ledger.map(r=>{const reg=s.signups.find(v=>v.id===r.signupId),e=s.events.find(v=>v.id===reg?.eventId);return `<tr><td><strong>${Number(r.points??r.delta)>0?'+':''}${r.points??r.delta}</strong></td><td>${x(({completion:"Verified completion",readiness:"Advance readiness",tasks:"Confirmed contribution",absence:"Reviewed absence"})[r.reason]||r.reason)}${r.reversalOf?' · adjustment':''}</td><td>${x(e?.title||'Service record')}</td><td>${x((r.createdAt||r.at||r.time||'').replace('T',' '))}</td></tr>`;}).join('')}</tbody></table></div>`:'<p class="game-empty">Your first points appear after an organizer confirms a verified shift.</p>'}</article>${absencePanel(s,id)}${rulesPanel()}`;
}
export function leaderboardView(s,id) {
  const u=student(s,id),rows=leaderboard(s,id);
  return `${head('School leaderboard',`${u.school} · lifetime reputation`)}<div class="alert"><span aria-hidden="true">◇</span><div><strong>${u.leaderboardOptIn?'Opted in':'Opted out'}</strong><p>Share an alias, points and badges after your first scored shift. <a href="#/profile">Leaderboard settings →</a></p></div></div><article class="card">${rows.length?`<div class="table-wrap"><table class="data-table"><thead><tr><th>Rank</th><th>Volunteer alias</th><th>Reputation</th><th>Badges</th></tr></thead><tbody>${rows.map(r=>`<tr><td><span class="rank-token">${r.rank}</span></td><td><strong>${x(r.alias)}</strong>${r.studentId===id?' <span class="tag">You</span>':''}</td><td><strong>${r.points}</strong> points</td><td>${r.badges.map(b=>`<span class="tag">${x(typeof b==='string'?b:b.title)}</span>`).join(' ')||'—'}</td></tr>`).join('')}</tbody></table></div>`:'<div class="game-empty"><h2>No ranked volunteers yet</h2><a class="button button-primary" href="#/explore">Find an opportunity</a></div>'}</article>${teamCard(s,id)}`;
}
export function studentShiftTools(s,r,e) {
  if(!r||!['approved','attended'].includes(r.status))return '';
  const sh=e.shifts.find(v=>v.id===r.shiftId),ready=s.readiness?.some(v=>v.signupId===r.id),before=s.clock<`${e.date}T${sh.start}`;
  return `<div class="student-shift-tools">${r.status==='approved'&&before?`<button class="button button-light button-small" type="button" data-action="ready" data-signup="${r.id}" ${ready?'disabled':''}>${ready?'✓ Readiness confirmed':'I’ve reviewed the shift'}</button><small>+2 points after verified completion.</small>`:''}${r.status==='approved'&&!r.checkIn&&s.clock>=`${e.date}T${sh.start}`&&s.clock<`${e.date}T${sh.end}`?`<form class="code-entry" data-form="submit-code"><input type="hidden" name="signupId" value="${r.id}"><div class="field"><label for="code-${r.id}">Organizer’s six-digit code</label><input id="code-${r.id}" name="code" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" autocomplete="off" required placeholder="000000"></div><button class="button button-primary" type="submit">Check in</button></form><small>Staff verify your hours after checkout.</small>`:''}${r.checkIn?`<span class="tag">Checked in at ${x(r.checkIn)}</span>`:''}</div>`;
}
export function codePanel(s,e) {
  return `<article class="card game-section"><h2>Shift check-in codes</h2><p>Codes expire after 10 demo minutes or at shift end. Check attendance in person before verifying hours.</p><div class="code-grid">${e.shifts.map(sh=>{const sessions=(s.codeSessions||[]).filter(c=>c.eventId===e.id&&c.shiftId===sh.id),c=sessions[sessions.length-1],active=c&&!c.revoked&&s.clock<c.expiresAt&&s.clock>=c.issuedAt;return `<section class="code-card"><h3>${x(sh.name)}</h3><p>${x(e.date)} · ${x(sh.start)}–${x(sh.end)}</p>${active?`<output class="attendance-code" aria-label="Current check-in code">${x(c.code)}</output><p>Expires ${x(c.expiresAt.replace('T',' '))}</p>`:'<p class="game-empty">No active code</p>'}<button type="button" class="button button-light" data-action="issue-code" data-event="${e.id}" data-shift="${sh.id}">${active?'Rotate code':'Generate code'}</button></section>`;}).join('')}</div></article>`;
}
export function assessmentPanel(s,eventId) {
  const records=s.hours.filter(h=>canReviewHour(s,h)&&(!eventId||h.eventId===eventId));
  return `<article class="card game-section"><h2>Shift assessments</h2>${records.length?records.map(h=>{const r=s.signups.find(r=>r.id===h.signupId),a=s.assessments?.find(v=>v.signupId===r?.id),u=student(s,h.studentId);return `<details class="assessment"><summary>${x(u?.name)} · ${x(h.title)} <span class="tag">${x(h.status)}</span></summary>${h.status==='verified'&&r?`<form data-form="assess-shift"><input type="hidden" name="signupId" value="${r.id}"><label class="check-card"><input type="checkbox" name="completed" ${a?.completed?'checked':''}><span>Completed shift<small>+10 points, plus any readiness points</small></span></label><label class="check-card"><input type="checkbox" name="tasksCompleted" ${a?.tasksCompleted?'checked':''}><span>Completed agreed tasks<small>+3 points for a completed shift</small></span></label><button class="button button-primary" type="submit">Save assessment</button></form>`:!r?'<p>Outside hours count toward service goals only.</p>':'<p>Verify hours to award points.</p>'}${h.status!=='pending'?`<form class="record-correction" data-form="correct-hour"><input type="hidden" name="hourId" value="${h.id}"><div class="field"><label for="correct-status-${h.id}">Correct record status</label><select id="correct-status-${h.id}" name="status"><option value="rejected">Rejected</option><option value="verified">Verified</option></select></div><div class="field"><label for="correct-reason-${h.id}">Reason for correction</label><input id="correct-reason-${h.id}" name="reason" required minlength="3" maxlength="500"></div><button class="button button-light" type="submit">Review correction</button></form>`:''}</details>`;}).join(''):'<p class="game-empty">No time cards to assess.</p>'}</article>`;
}
export function absencePanel(s,id) {
  const actor=s.users.find(u=>u.id===s.activeUser[s.role]),items=(s.absences||[]).filter(a=>s.role==='student'?a.studentId===id:s.role==='admin'||canManage(s,s.events.find(e=>e.id===a.eventId)));
  return `<article class="card game-section progress-record"><h2>${s.role==='student'?'Your absences':'Absence reviews'}</h2>${items.length?'<p>Only an admin-confirmed unexcused absence costs 5 points.</p>':''}${items.length?items.map(a=>{const r=s.signups.find(r=>r.id===a.signupId),e=s.events.find(e=>e.id===(a.eventId||r?.eventId)),u=student(s,a.studentId);return `<details class="assessment"><summary>${x(s.role==='student'?e?.title:u?.name+' · '+e?.title)} <span class="tag">${x(a.status||a.outcome||'pending')}</span></summary>${a.explanation?`<p><strong>Explanation:</strong> ${x(a.explanation)}</p>`:''}${a.reason?`<p><strong>Review:</strong> ${x(a.reason)}</p>`:''}${s.role==='student'?`<form data-form="absence-appeal"><input type="hidden" name="absenceId" value="${a.id}"><div class="field"><label for="appeal-${a.id}">Explain the absence or request a correction</label><textarea id="appeal-${a.id}" name="explanation" required minlength="3" maxlength="500">${x(a.explanation||'')}</textarea><small>Leave out medical details.</small></div><button class="button button-primary" type="submit">Send explanation</button></form>`:actor?.role==='admin'?`<form data-form="resolve-absence"><input type="hidden" name="absenceId" value="${a.id}"><div class="field"><label for="outcome-${a.id}">Review outcome</label><select id="outcome-${a.id}" name="outcome"><option value="excused">Excused · no penalty</option><option value="unexcused">Unexcused · −5 points</option></select></div><div class="field"><label for="reason-${a.id}">Review reason</label><textarea id="reason-${a.id}" name="reason" required minlength="3" maxlength="500"></textarea></div><button class="button button-primary" type="submit">Review decision</button></form>`:'<p>An admin reviews this case.</p>'}</details>`;}).join(''):'<p class="game-empty">No absences.</p>'}</article>`;
}

/* ==========================================================================
    Ω SYD OMEGA 91717 — SOVEREIGN WORKFLOW ENGINE (omega-workflow.js)
    
    Multi-step workflow orchestration for sovereign platform operations.
    Inspired by:
    - AWS Step Functions: state machine workflows with retry/catch
    - Salesforce Flow: declarative business process automation
    - Zapier: trigger → action → condition pipelines
    - Temporal.io: durable execution, long-running workflow reliability
    
    Built-in Sovereign Workflows:
    W1. ONBOARDING        — New member setup: sign→element→agent→first tasks
    W2. GATE_UNLOCK       — Gate achievement: validate→celebrate→notify→record
    W3. TRIAL_GRANT       — Owner grants trial: set→notify→chrono→log
    W4. TASK_COMPLETE     — Member completes task: validate→award→check gates→notify
    W5. APPROVAL_FLOW     — Member requests access: notify owner→wait→respond
    W6. DEDICATION_AWARD  — Daily dedication reached: celebrate→award→log
    W7. DATA_EXPORT       — GDPR export: collect→package→notify→deliver
    W8. REPORT_GENERATE   — Generate member progress report: query→build→cache
    ========================================================================== */
(function(){
  /* AUTH = sqrt(A^3+B^3+C^3) x phi/e is owned by OmegaCanon.authorityOf (omega-canon.js). The inline body is only
     the pre-load fallback; it is the single copy this file keeps. */
  function authOf(a,b,c){var C=window.OmegaCanon;if(C&&C.authorityOf)return C.authorityOf(a,b,c);return Math.sqrt(Math.pow(a,3)+Math.pow(b,3)+Math.pow(c,3))*1.6180339887/2.7182818285;}
  if(window.__omegaWorkflowActive) return;
  window.__omegaWorkflowActive = true;

  var _running = {}; /* active workflow instances */
  var _log = [];     /* local execution log */

  /* ── WORKFLOW DEFINITIONS ─────────────────────────────────────── */
  var WORKFLOWS = {
    onboarding: {
      name:'SOVEREIGN ONBOARDING',
      steps:['select_sign','assign_element_agent','set_initial_axes','send_welcome','record_event'],
      description:'Complete member onboarding after zodiac selection'
    },
    gate_unlock: {
      name:'GATE UNLOCK CEREMONY',
      steps:['verify_auth','compute_gate','show_celebration','record_achievement','notify_owner'],
      description:'Ceremonial gate unlock when member crosses authority threshold'
    },
    task_complete: {
      name:'TASK COMPLETION',
      steps:['validate_task','increment_axis','recompute_auth','check_gate','emit_events','log_activity'],
      description:'Full task completion pipeline with gate check and activity logging'
    },
    dedication_award: {
      name:'DEDICATION AWARD',
      steps:['verify_duration','award_axis_c','show_celebration','log_dedication'],
      description:'Award Axis C increment when daily dedication target is reached'
    },
    report_generate: {
      name:'PROGRESS REPORT',
      steps:['query_profile','query_tasks','query_dedications','build_report','cache_result'],
      description:'Generate comprehensive member progress report'
    }
  };

  /* ── STEP EXECUTORS ───────────────────────────────────────────── */
  var STEPS = {
    verify_auth: async function(ctx){
      var pr=window.__omegaCurrentProfile;
      if(!pr) return {ok:false,error:'no_session'};
      var PHI=1.6180339887,EU=2.7182818285;
      var a=Number(pr.axis_a||0.001),b=Number(pr.axis_b||0.001),c=Number(pr.axis_c||0.001);
      var auth=pr.is_owner?27.8367:authOf(a,b,c);
      return {ok:true,auth:auth,profile:pr};
    },
    compute_gate: async function(ctx){
      var auth=Number(ctx.auth||0);
      var canon=window.OmegaCanon;
      var structure=canon&&canon.structure||{};
      var authority=canon&&canon.authority||{};
      var gates=(structure.gate_thresholds||authority.gates||[]).map(Number).filter(function(v){return isFinite(v);});
      var names=(authority.gate_names||[]).map(String);
      if(!gates.length)return {ok:false,error:'canonical_gate_config_unavailable'};
      var gi=gates.findIndex(function(g){return auth<g;});
      var idx=gi<0?gates.length-1:gi;
      return {ok:true,gate_idx:idx,gate_name:names[idx]||('GATE '+(idx+1)),threshold:gates[idx]};
    },
    show_celebration: async function(ctx){
      /* Gate ceremonies are driven by authoritative sovereign.gate.unlocked events.
         This workflow may render ordinary task feedback only. */
      if(window.OmegaSDT&&window.OmegaSDT.pulse&&ctx._workflow!=='gate_unlock'){
        window.OmegaSDT.pulse('c',0.009,ctx.auth||0);
      }
      return {ok:true,shown:ctx._workflow!=='gate_unlock'};
    },
    emit_events: async function(ctx){
      if(window.OmegaOS){
        window.OmegaOS.events.emit('workflow:step_complete',ctx);
      }
      document.dispatchEvent(new CustomEvent('omega:task_complete',{detail:ctx,bubbles:false}));
      return {ok:true};
    },
    log_activity: async function(ctx){
      if(window.OmegaTelemetry){
        window.OmegaTelemetry.track('workflow_completed',{workflow:ctx._workflow,steps:ctx._steps_completed});
      }
      if(window.OmegaMemory){
        window.OmegaMemory.store('last_workflow:'+ctx._workflow,new Date().toISOString(),'episodic');
      }
      return {ok:true,logged:true};
    },
    record_event: async function(ctx){
      if(!window.__omegaSb||!window.__omegaCurrentProfile) return {ok:false,error:'no_authenticated_client'};
      /* The try/catch below cannot observe this failing: Supabase resolves
         {data:null,error} rather than throwing, so the old code returned
         {ok:true} whether or not the event was recorded (CLAUDE.md 8.1
         class 1). `recorded` now reports what actually happened. */
      var recErr=null;
      try{
        var rr=await window.__omegaSb.rpc('record_sovereign_event',{
          p_event_type:ctx._workflow||'workflow_complete',
          p_event_data:ctx,
          p_axis_delta:{a:0,b:0,c:0}
        });
        recErr=rr&&rr.error||null;
      }catch(e){recErr=e;}
      if(recErr){
        console.warn('[OmegaWorkflow] record_sovereign_event failed:',recErr.message||recErr);
        return {ok:false,error:'record_sovereign_event_failed',message:recErr.message||String(recErr)};
      }
      return {ok:true,recorded:true};
    },
    /* task_complete workflow steps — these were referenced but not implemented */
    validate_task: async function(ctx){
      if(!ctx.task||!ctx.axis) return {ok:false,error:'missing task or axis'};
      if(['a','b','c'].indexOf(String(ctx.axis))===-1) return {ok:false,error:'invalid axis'};
      return {ok:true,validated:true};
    },
    increment_axis: async function(ctx){
      if(!ctx.ok) return {ok:false,error:'validation_failed'};
      if(!window.__omegaSb) return {ok:false,error:'no_authenticated_client'};
      var axis=String(ctx.axis||'a');
      var kind=String(ctx.kind||ctx._workflow||'workflow');
      var task=String(ctx.task||ctx._instance);
      var title=String(ctx.title||ctx.task||'Workflow Task');
      var weight=Number(ctx.weight||0.12);
      try{
        var r=await window.__omegaSb.rpc('complete_task',{
          p_task_type:kind, p_task_name:task, p_axis_type:axis, p_description:title, p_points:weight
        });
        if(r.error) throw r.error;
        if(!r.data||r.data.ok!==true)return {ok:false,error:'complete_task_rejected',axis_result:r.data||{}};
        return {ok:true,applied:!!r.data.applied,axis_result:r.data};
      }catch(e){
        return {ok:false,error:'rpc_error',message:e.message||String(e)};
      }
    },
    recompute_auth: async function(ctx){
      var PHI=1.6180339887,EU=2.7182818285;
      var pr=window.__omegaCurrentProfile;
      if(!pr) return {ok:true};
      /* If axis was incremented, pull fresh values from server result */
      var ar=ctx.axis_result||{};
      var a=Number(ar.axis_a!=null?ar.axis_a:pr.axis_a||0.001),b=Number(ar.axis_b!=null?ar.axis_b:pr.axis_b||0.001),c=Number(ar.axis_c!=null?ar.axis_c:pr.axis_c||0.001);
      var auth=pr.is_owner?27.8367:authOf(a,b,c);
      return {ok:true,auth:auth,a:a,b:b,c:c};
    },
    build_report: async function(ctx){
      var pr=window.__omegaCurrentProfile;
      if(!pr) return {ok:false};
      var PHI=1.6180339887,EU=2.7182818285;
      var a=Number(pr.axis_a||0.001),b=Number(pr.axis_b||0.001),c=Number(pr.axis_c||0.001);
      var auth=pr.is_owner?27.8367:authOf(a,b,c);
      var report={
        generated:new Date().toISOString(),
        member:pr.display_name,
        auth:auth.toFixed(4),
        axis:{a:a.toFixed(3),b:b.toFixed(3),c:c.toFixed(3)},
        element:pr.element,sign:pr.sign,agent:pr.agent,
        tier:pr.subscription_tier,
        formula:'sqrt(A³+B³+C³)×φ/e',
        tasks_completed:ctx._tasks_count||0,
        dedications:ctx._dedications||[]
      };
      return {ok:true,report:report};
    },
    /* ── gate_unlock workflow ───────────────────────────────────── */
    record_achievement: async function(ctx){
      if(!window.__omegaSb||!window.__omegaCurrentProfile) return {ok:false,error:'no_authenticated_client'};
      /* `recorded:true` was returned unconditionally, from inside a try/catch
         that cannot catch a Supabase write failure — the workflow asserted the
         gate unlock had been recorded when it may not have been. */
      var gateErr=null;
      try{
        var gr=await window.__omegaSb.rpc('record_sovereign_event',{
          p_event_type:'gate.unlocked',
          p_event_data:{gate_name:ctx.gate_name,gate_idx:ctx.gate_idx,auth:ctx.auth},
          p_axis_delta:{a:0,b:0,c:0}
        });
        gateErr=gr&&gr.error||null;
      }catch(e){gateErr=e;}
      if(gateErr){
        console.warn('[OmegaWorkflow] gate.unlocked not recorded:',gateErr.message||gateErr);
        return {ok:false,error:'gate_event_record_failed',message:gateErr.message||String(gateErr)};
      }
      return {ok:true,recorded:true};
    },
    notify_owner: async function(ctx){
      if(window.OmegaOS){
        window.OmegaOS.events.emit('gate_unlock:achieved',{gate:ctx.gate_name,auth:ctx.auth,member:(window.__omegaCurrentProfile&&window.__omegaCurrentProfile.display_name)||'Sovereign'});
      }
      if(window.OmegaTelemetry){
        window.OmegaTelemetry.track('gate_unlocked',{gate:ctx.gate_name,auth:ctx.auth});
      }
      return {ok:true};
    },
    /* ── task_complete gate check ──────────────────────────────── */
    check_gate: async function(ctx){
      if(!ctx.auth) return {ok:true,gates_crossed:[]};
      var GATES=[2.3197,4.6394,6.9592,9.2789,11.5986,13.9183,16.2381,18.5578,20.8775,23.1972,25.517,27.8367];
      var GNAMES=['INITIATE','ACOLYTE','SCHOLAR','KEEPER','GUARDIAN','ARCHITECT','SOVEREIGN','VANGUARD','HERALD','ORACLE','PRIME','APEX'];
      var pr=window.__omegaCurrentProfile;
      var appliedDelta = Number(ctx.axis_result && ctx.axis_result.points);
      if(!Number.isFinite(appliedDelta)||appliedDelta<0) appliedDelta=0;
      var prev_auth=pr?Number(pr.is_owner?27.8367:ctx.auth-(ctx.axis_result&&ctx.axis_result.applied?appliedDelta:0)):0;
      var new_auth=ctx.auth;
      var crossed=[];
      for(var i=0;i<GATES.length;i++){
        if(prev_auth<GATES[i]&&new_auth>=GATES[i]) crossed.push({gate:i+1,name:GNAMES[i],threshold:GATES[i]});
      }
      if(crossed.length>0){
        var top=crossed[crossed.length-1];
        setTimeout(function(){
          if(window.OmegaWorkflow) window.OmegaWorkflow.run('gate_unlock',{auth:new_auth,gate_name:top.name,gate_idx:top.gate-1});
        },600);
      }
      return {ok:true,gates_crossed:crossed};
    },
    /* ── dedication_award workflow ─────────────────────────────── */
    verify_duration: async function(ctx){
      var DEDICATION=33437; /* 9h 17m 17s */
      var dur=Number(ctx.duration||0);
      if(dur<DEDICATION) return {ok:false,error:'dedication_not_reached',duration:dur,target:DEDICATION};
      return {ok:true,duration:dur,target:DEDICATION};
    },
    award_axis_c: async function(ctx){
      if(!ctx.ok) return {ok:false,error:'dedication_validation_failed'};
      if(!window.__omegaSb) return {ok:false,error:'no_authenticated_client'};
      var today=new Date().toISOString().slice(0,10);
      try{
        var r=await window.__omegaSb.rpc('complete_task',{
          p_task_type:'dedication',
          p_task_name:'dedication:daily:'+today,
          p_axis_type:'c',
          p_description:'Daily Dedication Target Reached',
          p_points:0.09
        });
        if(r.error) throw r.error;
        return {ok:true,applied:!!(r.data&&r.data.applied),axis_result:r.data||{}};
      }catch(e){
        return {ok:false,error:'rpc_error',message:e.message||String(e)};
      }
    },
    log_dedication: async function(ctx){
      if(window.OmegaTelemetry){
        window.OmegaTelemetry.track('dedication_completed',{duration:ctx.duration,applied:ctx.applied});
      }
      if(window.OmegaMemory){
        window.OmegaMemory.store('last_dedication',new Date().toISOString(),'episodic');
      }
      return {ok:true};
    },
    /* ── report_generate workflow ──────────────────────────────── */
    query_profile: async function(ctx){
      var pr=window.__omegaCurrentProfile;
      if(pr) return {ok:true,profile:pr};
      if(!window.__omegaSb) return {ok:false,error:'no_client'};
      var sess=await window.__omegaSb.auth.getSession();
      var uid=sess&&sess.data&&sess.data.session&&sess.data.session.user.id;
      if(!uid) return {ok:false,error:'no_session'};
      var r=await window.__omegaSb.from('profiles').select('*').eq('id',uid).maybeSingle();
      return {ok:!r.error,profile:r.data||{}};
    },
    query_tasks: async function(ctx){
      if(!window.__omegaSb) return {ok:false,error:'no_authenticated_client'};
      var sess=await window.__omegaSb.auth.getSession();
      var sr=sess&&sess.data&&sess.data.session;
      if(!sr) return {ok:false,error:'no_session'};
      var uid=sr.user&&sr.user.id;
      if(!uid) return {ok:false,error:'no_session'};
      try{
        var r=await window.__omegaSb.from('task_completions').select('id',{count:'exact',head:true}).eq('user_id',uid);
        if(r.error) return {ok:false,error:'task_query_failed',message:r.error.message||String(r.error)};
        return {ok:true,_tasks_count:Number(r.count||0)};
      }catch(e){return {ok:false,error:'task_query_failed',message:e.message||String(e)};}
    },
    query_dedications: async function(ctx){
      if(!window.__omegaSb) return {ok:false,error:'no_authenticated_client'};
      var sess=await window.__omegaSb.auth.getSession();
      var sr=sess&&sess.data&&sess.data.session;
      if(!sr) return {ok:false,error:'no_session'};
      var uid=sr.user&&sr.user.id;
      if(!uid) return {ok:false,error:'no_session'};
      try{
        var r=await window.__omegaSb.from('sovereign_events').select('*').eq('user_id',uid).eq('event_type','dedication.completed').order('occurred_at',{ascending:false}).limit(10);
        if(r.error) return {ok:false,error:'dedication_query_failed',message:r.error.message||String(r.error)};
        return {ok:true,_dedications:Array.isArray(r.data)?r.data:[]};
      }catch(e){return {ok:false,error:'dedication_query_failed',message:e.message||String(e)};}
    },
    cache_result: async function(ctx){
      if(window.OmegaMemory&&ctx.report){
        window.OmegaMemory.store('last_report',JSON.stringify(ctx.report),'semantic');
      }
      return {ok:true,cached:!!(ctx.report)};
    }
  };

  /* ── WORKFLOW EXECUTOR ────────────────────────────────────────── */
  async function run(workflowId, input){
    var def=WORKFLOWS[workflowId];
    if(!def){return{ok:false,error:'unknown_workflow:'+workflowId};}
    var instanceId=workflowId+'_'+Date.now();
    var ctx=Object.assign({_workflow:workflowId,_instance:instanceId,_steps_completed:0,_started:Date.now()},input||{});
    _running[instanceId]=ctx;
    var entry={id:instanceId,workflow:workflowId,started:new Date().toISOString(),steps:[],status:'running'};
    _log.push(entry);
    if(window.OmegaOS)window.OmegaOS.events.emit('workflow:started',{workflow:workflowId,instance:instanceId});
    /* Execute steps. A workflow is successful only when every declared step
       exists and explicitly returns ok !== false. This is deliberately fail-closed:
       a Supabase RPC/query failure must never become a completed workflow. */
    for(var i=0;i<def.steps.length;i++){
      var stepName=def.steps[i];
      var step=STEPS[stepName];
      if(!step){
        entry.steps.push({name:stepName,ok:false,error:'step_not_implemented',ts:Date.now()});
        ctx=Object.assign(ctx,{ok:false,error:'step_not_implemented',failed_step:stepName});
        entry.status='failed';
        break;
      }
      try{
        var result=await step(ctx);
        ctx=Object.assign(ctx,result||{});
        if(result&&result.ok===false){
          entry.steps.push({name:stepName,ok:false,error:result.error||'step_failed',ts:Date.now()});
          entry.status='failed';
          break;
        }
        ctx._steps_completed++;
        entry.steps.push({name:stepName,ok:true,ts:Date.now()});
      }catch(e){
        var message=e&&e.message?e.message:String(e);
        ctx=Object.assign(ctx,{ok:false,error:'step_exception',message:message,failed_step:stepName});
        entry.steps.push({name:stepName,ok:false,error:message,ts:Date.now()});
        entry.status='failed';
        break;
      }
    }
    if(entry.status==='running') entry.status='completed';
    entry.ended=new Date().toISOString();
    delete _running[instanceId];
    if(window.OmegaOS)window.OmegaOS.events.emit('workflow:completed',{workflow:workflowId,instance:instanceId,status:entry.status,ctx:ctx});
    return {ok:entry.status==='completed',instance:instanceId,result:ctx};
  }

  /* ── TRIGGER WORKFLOWS FROM EVENTS ──────────────────────────────── */
  document.addEventListener('omega:task_complete',function(e){
    if(e.detail&&!e.detail._workflow){
      run('task_complete',e.detail).catch(function(){});
    }
  });
  document.addEventListener('omega:populated',function(e){
    var pr=e.detail&&e.detail.profile;
    if(pr&&!pr.sign&&!pr.is_owner){
      /* No sign = needs onboarding */
      /* OmegaOnboard handles this directly, just emit event */
      if(window.OmegaOS)window.OmegaOS.events.emit('workflow:needs_onboarding',{profile:pr});
    }
  });

  window.OmegaWorkflow = {
    run: run,
    WORKFLOWS: WORKFLOWS,
    getLog: function(){ return _log.slice(-20); },
    getRunning: function(){ return Object.keys(_running); }
  };
})();

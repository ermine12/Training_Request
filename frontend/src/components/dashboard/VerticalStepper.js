import React from 'react';

// Shared component for the vertical application stepper across dashboards

const Step = ({ number, title, desc, isActive, isPast, isDeclined }) => {
  let circleClass = "w-8 h-8 rounded-full flex items-center justify-center border-2 shrink-0 font-bold transition-all z-10 relative ";
  let textTitleClass = "font-bold mb-1 text-sm ";
  let textDescClass = "text-[11px] leading-snug ";

  if (isDeclined) {
    circleClass += "border-[var(--dash-red)] text-[var(--dash-red)] bg-[var(--dash-surface)]";
    textTitleClass += "text-[var(--dash-red)]";
    textDescClass += "text-[var(--dash-red)]";
  } else if (isActive) {
    circleClass += "border-[var(--dash-gold)] text-[var(--dash-gold)] ring-4 ring-[var(--dash-gold)]/20 bg-[var(--dash-surface)]";
    textTitleClass += "text-[var(--dash-ink)]";
    textDescClass += "text-[var(--dash-ink3)]";
  } else if (isPast) {
    circleClass += "border-[var(--dash-gold)] bg-[var(--dash-gold)] text-white";
    textTitleClass += "text-[var(--dash-ink)]";
    textDescClass += "text-[var(--dash-ink3)]";
  } else {
    circleClass += "border-[var(--dash-border)] text-[var(--dash-dim)] bg-[var(--dash-surface2)]";
    textTitleClass += "text-[var(--dash-dim)]";
    textDescClass += "text-[var(--dash-dim)]";
  }

  return (
    <div className="flex gap-4 relative">
      <div className={circleClass}>
        {isPast && !isDeclined ? (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        ) : number}
      </div>
      <div className="pt-1 pb-8">
        <p className={textTitleClass}>{title}</p>
        <p className={textDescClass}>{desc}</p>
      </div>
    </div>
  );
};

export default function VerticalStepper({ request, currentApproval, milestones = [], agreement = null, onToggleMilestone }) {
  const getStageIndex = () => {
    if (!request) return 0;
    
    if (request.rejection_reason) return -1;
    if (currentApproval?.status === 'rejected') return -1;

    if (currentApproval?.step === 'program_manager_final_approval' && currentApproval?.status === 'approved') return 5;

    if (!currentApproval) return 1;

    switch (currentApproval.step) {
      case 'director_approval':
      case 'program_manager_initial_review':
        return 1;
      case 'staff_assignment':
        return 2;
      case 'staff_client_agreement':
        if (currentApproval.status === 'pending') return 3;
        return 4;
      case 'program_manager_final_approval':
        return 4;
      default:
        return 1;
    }
  };

  let currentIndex = getStageIndex();
  if (agreement && agreement.status === 'pending_signature') {
    currentIndex = 4;
  }

  return (
    <div className="bg-[var(--dash-surface2)] border border-[var(--dash-border)] p-6 h-full flex flex-col">
      <h3 className="text-xs font-bold uppercase tracking-[2px] text-[var(--dash-ink)] mb-8 border-b border-[var(--dash-border)] pb-4">
        Workflow Progress
      </h3>
      
      <div className="relative flex-1">
        {/* Connecting Line */}
        <div className="absolute left-[15px] top-4 bottom-12 w-[2px] bg-[var(--dash-border)]" />
        
        {/* Active Line Fill */}
        {currentIndex > 0 && currentIndex !== -1 && (
          <div 
            className="absolute left-[15px] top-4 w-[2px] bg-[var(--dash-gold)] transition-all duration-1000"
            style={{ height: `${(currentIndex - 1) * 25}%` }} 
          />
        )}

        <Step 
          number="1" 
          title="Submitted" 
          desc="Application received and pending initial review."
          isActive={currentIndex === 1}
          isPast={currentIndex > 1}
          isDeclined={currentIndex === -1}
        />
        <Step 
          number="2" 
          title="Staff Assigned" 
          desc="Staff is assigned for negotiation and resource allocation."
          isActive={currentIndex === 2}
          isPast={currentIndex > 2}
        />

        {/* Dynamic Milestones shown when in negotiation or later */}
        {currentIndex >= 3 && milestones.length > 0 && (
          <div className="ml-8 border-l-[2px] border-dashed border-[var(--dash-border)] pl-6 pb-6 pt-2 space-y-4 mt-2 relative">
             {milestones.map((m) => {
               const isClickable = !!onToggleMilestone;
               return (
                 <div 
                   key={m.milestone_id} 
                   className={`relative ${isClickable ? 'cursor-pointer group' : ''}`}
                   onClick={() => isClickable && onToggleMilestone(m.milestone_id, m.status)}
                 >
                    <div className={`absolute -left-[31px] top-1 w-3 h-3 rounded-full border-2 transition-colors ${m.status === 'agreed' ? 'bg-[var(--dash-gold)] border-[var(--dash-gold)]' : 'bg-[var(--dash-surface)] border-[var(--dash-dim)]'} ${isClickable && 'group-hover:border-[var(--dash-gold)] group-hover:bg-[var(--dash-gold)] group-hover:bg-opacity-50'}`} />
                    <p className={`text-xs font-bold transition-colors ${m.status === 'agreed' ? 'text-[var(--dash-ink)]' : 'text-[var(--dash-dim)]'} ${isClickable && 'group-hover:text-[var(--dash-gold)]'}`}>{m.title}</p>
                    <p className={`text-[10px] uppercase tracking-widest mt-0.5 transition-colors ${m.status === 'agreed' ? 'text-[var(--dash-gold)]' : 'text-[var(--dash-dim)]'}`}>
                      {m.status === 'agreed' ? 'Agreed' : (isClickable ? 'Click to mark agreed' : 'Pending Review')}
                    </p>
                 </div>
               );
             })}
          </div>
        )}

        {currentIndex < 3 && (
          <Step 
            number="3" 
            // title="Negotiation" // [OLD]
            title="Discussion"
            desc="Coordinating curriculum, dates, and final costs."
            isActive={currentIndex === 3}
            isPast={currentIndex > 3}
          />
        )}

        <Step 
          number="4" 
          title="Proposed Agreement" 
          desc="Agreement proposed and pending response."
          isActive={currentIndex === 4}
          isPast={currentIndex > 4}
        />
        <Step 
          number="5" 
          title="Scheduled" 
          desc="Training cleared and scheduled."
          isActive={currentIndex === 5}
          isPast={currentIndex > 5}
        />
      </div>
    </div>
  );
}

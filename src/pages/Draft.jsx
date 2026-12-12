import { useTranslation } from "../context/LanguageContext";
import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useMail } from "../context/MailContext";
import { MdDrafts, MdRefresh } from "react-icons/md";
import EmailList from "../components/EmailList";
import EmailDetails from "../components/EmailDetails";
import { useTheme } from "../context/ThemeContext";

import BulkActionsToolbar from "../components/BulkActionsToolbar";
import ReadingPaneLayout from "../components/ReadingPaneLayout";
import { getDraftAttachments } from "../utils/draftAttachmentStorage";

const Draft = ({ searchQuery }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, readingPaneMode } = useTheme();
  const { emails, loading, isRefreshing, fetchError, fetchEmails, refreshEmails, handleToggleStar, handleMoveToTrash, handleApplyLabel, handleArchive, handleSnooze, openCompose, matchesDateFilter } = useMail();
  const [selectedEmailUid, setSelectedEmailUid] = useState(null);
  const selectedEmail = emails.find((e) => String(e.uid) === String(selectedEmailUid));

  const [selectedIds, setSelectedIds] = useState(new Set());
  const handleToggleSelect = (uid) => {
    const strUid = String(uid);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(strUid)) next.delete(strUid);
      else next.add(strUid);
      return next;
    });
  };

  useEffect(() => {
    setSelectedEmailUid(null);
    setSelectedIds(new Set());
  }, [location.pathname]);

  useEffect(() => {
    fetchEmails('draft');
  }, [fetchEmails]);

  useEffect(() => {
    const handleBnxOpenEmail = (event) => {
      const emailToOpen = event?.detail?.email;
      if (!emailToOpen) return;
      const restored = getDraftAttachments(emailToOpen);
      const enrichedEmail = {
        ...emailToOpen,
        attachments: (restored && restored.length > 0) ? restored : emailToOpen.attachments,
        attachmentsJson: (restored && restored.length > 0) ? JSON.stringify(restored) : emailToOpen.attachmentsJson,
      };
      openCompose({ draft: enrichedEmail });
    };
    window.addEventListener("bnx-open-email", handleBnxOpenEmail);
    return () => window.removeEventListener("bnx-open-email", handleBnxOpenEmail);
  }, [openCompose]);

  const visibleEmails = emails.filter((e) =>
    typeof matchesDateFilter === 'function' ? matchesDateFilter(e) : true
  );

  const handleSelectEmail = (email) => {
    const restored = getDraftAttachments(email);
    const enrichedEmail = {
      ...email,
      attachments: (restored && restored.length > 0) ? restored : email.attachments,
      attachmentsJson: (restored && restored.length > 0) ? JSON.stringify(restored) : email.attachmentsJson,
    };
    openCompose({ draft: enrichedEmail });
  };

  
  const handleForward = (email) => {
    openCompose({
      forward: true,
      subject: email.subject?.startsWith("Fwd:") ? email.subject : `Fwd: ${email.subject || ""}`,
      originalBody: email.body,
      originalEmail: email,
    });
  };
const handleReply = (email) => {
    // Open draft in composer
    const restored = getDraftAttachments(email);
    const enrichedEmail = {
      ...email,
      attachments: (restored && restored.length > 0) ? restored : email.attachments,
      attachmentsJson: (restored && restored.length > 0) ? JSON.stringify(restored) : email.attachmentsJson,
    };
    openCompose({
      draft: enrichedEmail
    });
    setSelectedEmailUid(null); // Close the detail view
  };

  if (loading) {
    return (
      <div
        className="flex items-center justify-center h-screen"
        style={{ backgroundColor: theme.bg }}
      >
        <div
          className="animate-spin rounded-full h-10 w-10 border-b-2"
          style={{ borderColor: theme.accent }}
        />
      </div>
    );
  }

  
  const detailsComponent = selectedEmail ? (
<EmailDetails
      emailList={visibleEmails}
      onNavigate={(email) => setSelectedEmailUid(email.uid)}
          email={selectedEmail}
          onBack={() => setSelectedEmailUid(null)}
          onClose={() => setSelectedEmailUid(null)}
          onDelete={(uid) => {
            handleMoveToTrash(uid, "draft");
            setSelectedEmailUid(null);
          }}
          onStar={(uid, f) => handleToggleStar(uid, f || "draft")}
          onArchive={(uid) => {
            handleArchive(uid, "draft");
            setSelectedEmailUid(null);
          }}
          onReply={handleReply}
          onForward={handleForward}
          onApplyLabel={handleApplyLabel}
          onSnooze={handleSnooze}
        />
  ) : null;

  const headerComponent = selectedIds.size > 0 ? (

            <BulkActionsToolbar
              selectedIds={selectedIds}
              setSelectedIds={setSelectedIds}
              visibleEmails={visibleEmails}
              folder="draft"
            />
          
  ) : (

            <div
              className="p-4 sm:p-5 border-b flex items-center justify-between shrink-0 bg-transparent"
              style={{ borderColor: theme.border }}
            >
              <h2
                className="text-base font-bold flex items-center gap-2"
                style={{ color: theme.text }}
              >
                <MdDrafts className="text-primary" size={20} style={{ color: theme.accent }} /> Drafts
                <span
                  className="ml-2 text-xs font-normal"
                  style={{ color: theme.subText }}
                >
                  ({emails.length})
                </span>
              </h2>
              <button
                onClick={() => refreshEmails("draft")}
                disabled={loading || isRefreshing}
                className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 disabled:opacity-50 flex items-center justify-center cursor-pointer shrink-0"
                title={t("common.refresh", "Refresh mail")}
              >
                <MdRefresh size={18} className={(loading || isRefreshing) ? "animate-spin" : ""} />
              </button>
            </div>
          
  );

  const listComponent = (
    <div className="flex-1 flex flex-col overflow-hidden">
{emails.length === 0 && !fetchError ? (
              <div className="flex flex-col items-center justify-center min-h-[50vh] text-center px-4">
                <span className="text-5xl mb-3">📝</span>
                <p
                  className="text-base font-semibold mb-1"
                  style={{ color: theme.text }}
                >
                  No drafts
                </p>
                <p className="text-sm mb-4" style={{ color: theme.subText }}>
                  Draft emails you save will appear here
                </p>
                <button
                  onClick={() => openCompose()}
                  className="px-4 py-2 rounded-full text-white text-sm cursor-pointer shadow-sm hover:shadow hover:-translate-y-0.5 transition-all"
                  style={{ backgroundColor: theme.accent }}
                >
                  Compose Email
                </button>
              </div>
            ) : (
              <EmailList
                emails={visibleEmails}
                currentFolder="draft"
                selectedEmailId={selectedEmail?.uid}
                onSelectEmail={handleSelectEmail}
                onStar={(uid, f) => handleToggleStar(uid, f || "draft")}
                onArchive={(uid) => handleArchive(uid, "draft")}
                onDelete={(uid) => handleMoveToTrash(uid, "draft")}
                onSnooze={handleSnooze}
                showTo={true}
                selectedIds={selectedIds}
                onToggleSelect={handleToggleSelect}
              />
            )}
    </div>
  );

  return (
    <ReadingPaneLayout
      mode={readingPaneMode || 'no_split'}
      hasSelection={!!selectedEmail}
      listComponent={listComponent}
      detailsComponent={detailsComponent}
      headerComponent={headerComponent}
    />
  );

};

export default Draft;

import ChatBox from '../../../components/chat/ChatBox';
import { PageHeader } from '../../../components/common';

function AdminChatPage() {
  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Admin Chat"
        subtitle="Your private one-to-one conversation with the administrator"
      />
      <div className="flex-1 min-h-0">
        <ChatBox showList={false} />
      </div>
    </div>
  );
}

export default AdminChatPage;

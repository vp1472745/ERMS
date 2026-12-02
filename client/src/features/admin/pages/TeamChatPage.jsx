import ChatBox from '../../../components/chat/ChatBox';
import { PageHeader } from '../../../components/common';

function TeamChatPage() {
  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Team Chat"
        subtitle="One-to-one private messaging with each team member"
      />
      <div className="flex-1 min-h-0">
        <ChatBox showList={true} />
      </div>
    </div>
  );
}

export default TeamChatPage;

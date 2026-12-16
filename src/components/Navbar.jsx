import React from 'react';
import { Zap, Calendar, Video, ScrollText, LayoutDashboard, Megaphone, BadgeCheck, IndianRupee, ShieldAlert, Flag, Images, ListChecks, Wallet } from 'lucide-react';

export default function Navbar({
  department,
  activeTab,
  onSelectTab,
  queueCount,
  scheduledCount,
  pendingBoonCount = 0,
  isInCall
}) {
  const boardingTabs = (
    <>
      <button className={`nav-tab ${activeTab === 'queue' ? 'active' : ''}`} onClick={() => onSelectTab('queue')} type="button">
        <Zap size={16} />
        <span>Instant Queue</span>
        <span className="tab-badge">{queueCount}</span>
      </button>
      <button className={`nav-tab ${activeTab === 'scheduled' ? 'active' : ''}`} onClick={() => onSelectTab('scheduled')} type="button">
        <Calendar size={16} />
        <span>Scheduled Slots</span>
        <span className="tab-badge">{scheduledCount}</span>
      </button>
      <button className={`nav-tab ${activeTab === 'boons' ? 'active' : ''}`} onClick={() => onSelectTab('boons')} type="button">
        <BadgeCheck size={16} />
        <span>Boon Approvals</span>
        <span className="tab-badge">{pendingBoonCount}</span>
      </button>
      <button className={`nav-tab ${activeTab === 'allboons' ? 'active' : ''}`} onClick={() => onSelectTab('allboons')} type="button">
        <ListChecks size={16} />
        <span>All Boons</span>
      </button>
      <button className={`nav-tab ${activeTab === 'pricing' ? 'active' : ''}`} onClick={() => onSelectTab('pricing')} type="button">
        <IndianRupee size={16} />
        <span>Pricing</span>
      </button>
      <button className={`nav-tab ${activeTab === 'catalog' ? 'active' : ''}`} onClick={() => onSelectTab('catalog')} type="button">
        <Images size={16} />
        <span>Catalog</span>
      </button>
      <button className={`nav-tab ${activeTab === 'doers' ? 'active' : ''}`} onClick={() => onSelectTab('doers')} type="button">
        <ShieldAlert size={16} />
        <span>Doer Monitor</span>
      </button>
      <button className={`nav-tab ${activeTab === 'reports' ? 'active' : ''}`} onClick={() => onSelectTab('reports')} type="button">
        <Flag size={16} />
        <span>Reports</span>
      </button>
      <button className={`nav-tab ${activeTab === 'room' ? 'active' : ''}`} onClick={() => onSelectTab('room')} type="button">
        <Video size={16} />
        <span>Live Assessment Room</span>
        {isInCall && <span className="live-tag">LIVE</span>}
      </button>
      <button className={`nav-tab ${activeTab === 'history' ? 'active' : ''}`} onClick={() => onSelectTab('history')} type="button">
        <ScrollText size={16} />
        <span>Evaluation Log</span>
      </button>
    </>
  );

  const adminTabs = (
    <>
      <button className={`nav-tab ${activeTab === 'monitor' ? 'active' : ''}`} onClick={() => onSelectTab('monitor')} type="button">
        <LayoutDashboard size={16} />
        <span>Monitor</span>
        <span className="tab-badge">{queueCount + scheduledCount}</span>
      </button>
      <button className={`nav-tab ${activeTab === 'accounts' ? 'active' : ''}`} onClick={() => onSelectTab('accounts')} type="button">
        <Wallet size={16} />
        <span>Accounts</span>
      </button>
      {boardingTabs}
    </>
  );

  const marketingTabs = (
    <>
      <button className={`nav-tab ${activeTab === 'queue' ? 'active' : ''}`} onClick={() => onSelectTab('queue')} type="button">
        <Zap size={16} />
        <span>Instant Queue</span>
        <span className="tab-badge">{queueCount}</span>
      </button>
      <button className={`nav-tab ${activeTab === 'scheduled' ? 'active' : ''}`} onClick={() => onSelectTab('scheduled')} type="button">
        <Calendar size={16} />
        <span>Scheduled</span>
        <span className="tab-badge">{scheduledCount}</span>
      </button>
      <button className={`nav-tab ${activeTab === 'boons' ? 'active' : ''}`} onClick={() => onSelectTab('boons')} type="button">
        <BadgeCheck size={16} />
        <span>Boons</span>
        <span className="tab-badge">{pendingBoonCount}</span>
      </button>
      <button className={`nav-tab ${activeTab === 'allboons' ? 'active' : ''}`} onClick={() => onSelectTab('allboons')} type="button">
        <ListChecks size={16} />
        <span>All Boons</span>
      </button>
      <button className={`nav-tab ${activeTab === 'pricing' ? 'active' : ''}`} onClick={() => onSelectTab('pricing')} type="button">
        <IndianRupee size={16} />
        <span>Pricing</span>
      </button>
      <button className={`nav-tab ${activeTab === 'catalog' ? 'active' : ''}`} onClick={() => onSelectTab('catalog')} type="button">
        <Images size={16} />
        <span>Catalog</span>
      </button>
      <button className={`nav-tab ${activeTab === 'doers' ? 'active' : ''}`} onClick={() => onSelectTab('doers')} type="button">
        <ShieldAlert size={16} />
        <span>Doer Monitor</span>
      </button>
      <button className={`nav-tab ${activeTab === 'reports' ? 'active' : ''}`} onClick={() => onSelectTab('reports')} type="button">
        <Flag size={16} />
        <span>Reports</span>
      </button>
      <button className={`nav-tab ${activeTab === 'room' ? 'active' : ''}`} onClick={() => onSelectTab('room')} type="button">
        <Video size={16} />
        <span>Live Call</span>
        {isInCall && <span className="live-tag">LIVE</span>}
      </button>
      <button className={`nav-tab ${activeTab === 'marketing' ? 'active' : ''}`} onClick={() => onSelectTab('marketing')} type="button">
        <Megaphone size={16} />
        <span>Overview</span>
      </button>
      <button className={`nav-tab ${activeTab === 'history' ? 'active' : ''}`} onClick={() => onSelectTab('history')} type="button">
        <ScrollText size={16} />
        <span>Certified</span>
      </button>
    </>
  );

  return (
    <nav className="admin-nav">
      {department === 'admin' && adminTabs}
      {department === 'marketing' && marketingTabs}
      {department === 'boarding' && boardingTabs}
    </nav>
  );
}

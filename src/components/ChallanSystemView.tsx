import React, { useState } from 'react';
import {
  Challan,
  StolenVehicleRecord,
  DriverLicenseRecord
} from '../types/traffic';
import { trafficSimulator } from '../services/trafficSimulation';
import {
  FileText,
  Search,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Printer,
  Download,
  Filter,
  User,
  Plus,
  Trash2,
  Calendar,
  X
} from 'lucide-react';

interface ChallanSystemViewProps {
  challans: Challan[];
  stolenRegistry: StolenVehicleRecord[];
  driverLicenses: DriverLicenseRecord[];
  speedLimit: number;
}

export const ChallanSystemView: React.FC<ChallanSystemViewProps> = ({
  challans,
  stolenRegistry,
  driverLicenses,
  speedLimit
}) => {
  const [activeTab, setActiveTab] = useState<'challans' | 'stolen' | 'licenses'>('challans');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterViolation, setFilterViolation] = useState<string>('ALL');
  const [selectedReceipt, setSelectedReceipt] = useState<Challan | null>(null);

  // New Stolen vehicle form state
  const [newStolenPlate, setNewStolenPlate] = useState('');
  const [newStolenModel, setNewStolenModel] = useState('');
  const [newStolenOwner, setNewStolenOwner] = useState('');
  const [newStolenFIR, setNewStolenFIR] = useState('');
  const [showAddStolenModal, setShowAddStolenModal] = useState(false);

  const filteredChallans = challans.filter(ch => {
    const matchesSearch =
      ch.vehicle_no.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ch.camera_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ch.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesViolation = filterViolation === 'ALL' || ch.violation === filterViolation;
    return matchesSearch && matchesViolation;
  });

  const totalFineCollected = challans.reduce((sum, ch) => sum + ch.fine_amount, 0);

  const handleAddStolen = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStolenPlate.trim()) return;

    trafficSimulator.addStolenVehicle({
      plate: newStolenPlate.trim().toUpperCase(),
      model: newStolenModel.trim() || 'Unspecified Motor Vehicle',
      owner: newStolenOwner.trim() || 'Police Complainant',
      reported_date: new Date().toISOString().slice(0, 10),
      fir_number: newStolenFIR.trim() || `FIR-${Math.floor(100 + Math.random() * 900)}/NH299`
    });

    setNewStolenPlate('');
    setNewStolenModel('');
    setNewStolenOwner('');
    setNewStolenFIR('');
    setShowAddStolenModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
            <span>AUTOMATED ENFORCEMENT</span>
            <span aria-hidden="true">·</span>
            <span>SECTION 8 SPECIFICATION</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-400">MOTOR VEHICLES (AMENDMENT) ACT</span>
          </div>
          <h2 className="text-lg font-bold text-white tracking-tight mt-0.5">
            Auto E-Challan & Stolen Vehicle Intercept Registry
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time optical & telemetry rule checking: Red light jumps, helmet/seatbelt, window black film, speeding, and stolen vehicle lookup.
          </p>
        </div>

        {/* Aggregate Stats */}
        <div className="flex items-center gap-3">
          <div className="bg-slate-950 px-3.5 py-2 rounded-lg border border-slate-800 text-right">
            <span className="text-[10px] text-slate-400 block">Total Issued</span>
            <span className="text-base font-bold font-mono text-white tabular-nums">{challans.length}</span>
          </div>
          <div className="bg-slate-950 px-3.5 py-2 rounded-lg border border-slate-800 text-right">
            <span className="text-[10px] text-slate-400 block">Fine Value</span>
            <span className="text-base font-bold font-mono text-amber-400 tabular-nums">
              ₹{totalFineCollected.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Main Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('challans')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 ${
            activeTab === 'challans'
              ? 'bg-slate-800 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <FileText className="w-3.5 h-3.5 text-amber-400" />
          Live E-Challans ({challans.length})
        </button>
        <button
          onClick={() => setActiveTab('stolen')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 ${
            activeTab === 'stolen'
              ? 'bg-slate-800 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
          Stolen Vehicle Hotlist ({stolenRegistry.length})
        </button>
        <button
          onClick={() => setActiveTab('licenses')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 ${
            activeTab === 'licenses'
              ? 'bg-slate-800 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <User className="w-3.5 h-3.5 text-cyan-400" />
          Driver License & Owner Records ({driverLicenses.length})
        </button>
      </div>

      {/* TAB 1: LIVE E-CHALLANS */}
      {activeTab === 'challans' && (
        <div className="space-y-4">
          {/* Filter and Search Bar */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search by Vehicle Plate (e.g. UP61), Camera ID, or Challan No..."
                className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={filterViolation}
                onChange={e => setFilterViolation(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
              >
                <option value="ALL">All Violations</option>
                <option value="RED_LIGHT_JUMP">Red Light Jump</option>
                <option value="NO_HELMET">No Helmet</option>
                <option value="NO_SEATBELT">No Seatbelt</option>
                <option value="BLACK_FILM">Black Film (Tinted Glass)</option>
                <option value="OVER_SPEEDING">Over Speeding</option>
                <option value="STOLEN_VEHICLE">Stolen Vehicle</option>
              </select>
            </div>
          </div>

          {/* Challans Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 font-mono uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Challan No / Time</th>
                    <th className="px-4 py-3">Vehicle Plate</th>
                    <th className="px-4 py-3">Violation Details</th>
                    <th className="px-4 py-3">Camera Node</th>
                    <th className="px-4 py-3 text-right">Fine Amount</th>
                    <th className="px-4 py-3">Next Crossing Relay</th>
                    <th className="px-4 py-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filteredChallans.map(ch => (
                    <tr key={ch.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3">
                        <span className="font-mono font-semibold text-white block">{ch.id}</span>
                        <span className="text-[10px] text-slate-500 font-mono">{ch.timestamp}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono font-bold text-slate-100 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                          {ch.vehicle_no}
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">{ch.driver_name}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold inline-block ${
                          ch.violation === 'STOLEN_VEHICLE'
                            ? 'bg-rose-950 text-rose-300 border border-rose-800'
                            : ch.violation === 'RED_LIGHT_JUMP'
                            ? 'bg-red-950 text-red-300 border border-red-800'
                            : ch.violation === 'OVER_SPEEDING'
                            ? 'bg-amber-950 text-amber-300 border border-amber-800'
                            : 'bg-slate-800 text-slate-200'
                        }`}>
                          {ch.violation.replace(/_/g, ' ')}
                        </span>
                        <span className="text-[11px] text-slate-400 block mt-0.5 leading-tight">
                          {ch.violation_name}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-cyan-400">
                        {ch.camera_id}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-amber-400 text-sm tabular-nums">
                        ₹{ch.fine_amount.toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        {ch.notify_next_crossing ? (
                          <span className="text-[10px] text-cyan-400 font-mono flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-cyan-400" />
                            Relayed P2P
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-500 font-mono">Central Only</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setSelectedReceipt(ch)}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs transition-colors"
                        >
                          View Receipt
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredChallans.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                        No challan records matching your filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: STOLEN VEHICLE HOTLIST */}
      {activeTab === 'stolen' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-400">
              When any camera reads a number plate matching this list, it immediately forces a <strong>RED light stop</strong>, triggers speaker voice broadcast <em>"Yahin se chori ki gaadi paas hui hai"</em>, and notifies Boss PC Dell 3310.
            </p>
            <button
              onClick={() => setShowAddStolenModal(true)}
              className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Stolen Vehicle
            </button>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 font-mono uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Plate Number</th>
                    <th className="px-4 py-3">Vehicle Description</th>
                    <th className="px-4 py-3">Registered Owner</th>
                    <th className="px-4 py-3">Police FIR No.</th>
                    <th className="px-4 py-3">Reported Date</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {stolenRegistry.map(item => (
                    <tr key={item.plate} className="hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3">
                        <span className="font-mono font-bold text-rose-300 bg-rose-950/80 px-2 py-0.5 rounded border border-rose-800">
                          {item.plate}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-200 font-medium">
                        {item.model}
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        {item.owner}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-400">
                        {item.fir_number}
                      </td>
                      <td className="px-4 py-3 text-slate-400 font-mono text-[11px]">
                        {item.reported_date}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => trafficSimulator.removeStolenVehicle(item.plate)}
                          title="Remove from hotlist (Recovered)"
                          className="p-1 text-slate-400 hover:text-rose-400 rounded transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DRIVER LICENSES */}
      {activeTab === 'licenses' && (
        <div className="space-y-4">
          <p className="text-xs text-slate-400">
            Registered vehicle owners & driver license registry synced across Dell 3310 and Edge AI nodes for instant driver identification on OCR match.
          </p>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 font-mono uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">DL Number</th>
                    <th className="px-4 py-3">Holder Name</th>
                    <th className="px-4 py-3">Contact Phone</th>
                    <th className="px-4 py-3">Registered Vehicle Plate</th>
                    <th className="px-4 py-3">Validity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {driverLicenses.map(dl => (
                    <tr key={dl.dl_number} className="hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3 font-mono font-semibold text-white">
                        {dl.dl_number}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-200">
                        {dl.holder_name}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-400">
                        {dl.phone}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono font-bold text-slate-100 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                          {dl.registered_plate}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-emerald-400">
                        Valid till {dl.valid_till}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Official E-Challan Receipt Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl p-6 relative">
            <button
              onClick={() => setSelectedReceipt(null)}
              className="absolute right-4 top-4 p-1.5 text-slate-400 hover:text-white rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center pb-4 border-b border-slate-800">
              <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400 block mb-1">
                GOVERNMENT OF UTTAR PRADESH · TRAFFIC POLICE
              </span>
              <h3 className="text-base font-bold text-white tracking-tight">
                NH-299 Intelligent Enforcement Notice
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Challan ID: <span className="font-mono text-white">{selectedReceipt.id}</span>
              </p>
            </div>

            <div className="py-4 space-y-3 text-xs">
              <div className="flex justify-between items-center py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Vehicle Registration:</span>
                <span className="font-mono font-bold text-white text-sm bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                  {selectedReceipt.vehicle_no}
                </span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Registered Driver:</span>
                <span className="font-medium text-white">{selectedReceipt.driver_name}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Violation:</span>
                <span className="font-semibold text-rose-300">{selectedReceipt.violation_name}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Capturing Camera Node:</span>
                <span className="font-mono text-cyan-400">{selectedReceipt.camera_id}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Location:</span>
                <span className="text-slate-300">{selectedReceipt.location}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Timestamp:</span>
                <span className="font-mono text-slate-300">{selectedReceipt.timestamp}</span>
              </div>
              <div className="flex justify-between items-center py-2 bg-slate-950 px-3 rounded-lg border border-slate-800 mt-2">
                <span className="text-slate-300 font-semibold">Total Penalty Amount:</span>
                <span className="font-mono text-lg font-bold text-amber-400">
                  ₹{selectedReceipt.fine_amount.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="pt-4 flex gap-2">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                Print Notice
              </button>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="flex-1 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Stolen Vehicle Modal */}
      {showAddStolenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <form
            onSubmit={handleAddStolen}
            className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-6 relative shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                Add Vehicle to Stolen Hotlist
              </h3>
              <button
                type="button"
                onClick={() => setShowAddStolenModal(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Vehicle License Plate *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. UP61AB9999"
                  value={newStolenPlate}
                  onChange={e => setNewStolenPlate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono uppercase focus:outline-none focus:border-rose-400"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Make & Model</label>
                <input
                  type="text"
                  placeholder="e.g. Hero Splendor Plus (Black)"
                  value={newStolenModel}
                  onChange={e => setNewStolenModel(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-rose-400"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Owner Name</label>
                <input
                  type="text"
                  placeholder="e.g. Rajesh Kumar"
                  value={newStolenOwner}
                  onChange={e => setNewStolenOwner(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-rose-400"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Police FIR Number</label>
                <input
                  type="text"
                  placeholder="e.g. FIR-881/KSH"
                  value={newStolenFIR}
                  onChange={e => setNewStolenFIR(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-rose-400"
                />
              </div>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setShowAddStolenModal(false)}
                className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-lg transition-colors"
              >
                Save & Broadcast Hotlist
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

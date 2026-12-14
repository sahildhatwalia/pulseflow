import React, { useState, useMemo } from 'react';
import { BedDouble, DoorOpen, Sparkles, Ban, CheckCircle2, User } from 'lucide-react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  StatusBadge,
  EsiBadge,
  Modal,
  EmptyState,
  useToast,
} from '../ui/index.js';

const ROOM_STYLE = {
  vacant: 'border-green-300 bg-green-50/70 dark:border-green-800 dark:bg-green-950/25',
  available: 'border-green-300 bg-green-50/70 dark:border-green-800 dark:bg-green-950/25',
  occupied: 'border-red-300 bg-red-50/70 dark:border-red-800 dark:bg-red-950/25',
  cleaning: 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/25',
  blocked: 'border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-900',
};

export function ExamBaysView({
  rooms = [],
  patients = [],
  departments = [],
  providers = [],
  selectedDepartmentId = 'all',
  onStatusUpdate,
  onRoomStatusUpdate,
}) {
  const { toast } = useToast();
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [draggedPatientId, setDraggedPatientId] = useState(null);

  const scopedRooms = useMemo(() => {
    if (selectedDepartmentId === 'all') return rooms;
    return rooms.filter((r) => r.departmentId === selectedDepartmentId);
  }, [rooms, selectedDepartmentId]);

  const waitingPatients = useMemo(() => {
    return patients
      .filter((p) => {
        if (selectedDepartmentId !== 'all' && p.departmentId !== selectedDepartmentId) return false;
        return ['checked_in', 'in_triage', 'triage_completed', 'waiting_for_bed'].includes(p.status);
      })
      .sort((a, b) => Number(a.esiLevel) - Number(b.esiLevel));
  }, [patients, selectedDepartmentId]);

  const assignPatientToRoom = async (patientId, room) => {
    const patient = patients.find((p) => p.id === patientId);
    if (!patient) return;
    if (room.status !== 'vacant' && room.status !== 'available') {
      toast({ type: 'warning', title: `${room.name} is not available`, description: `Current status: ${room.status}` });
      return;
    }
    try {
      const deptProv = providers.find((pr) => pr.departmentId === room.departmentId);
      await onStatusUpdate(patient.id, {
        status: 'in_treatment',
        assignedRoomId: room.id,
        assignedProviderId: deptProv?.id,
      });
      toast({ type: 'success', title: `Assigned ${patient.displayToken} → ${room.name}` });
      setSelectedRoom(null);
    } catch (err) {
      toast({ type: 'error', title: 'Assignment failed', description: err.message });
    }
  };

  const handleRoomTransition = async (room, newStatus) => {
    try {
      await onRoomStatusUpdate?.(room.id, {
        status: newStatus,
        ...(newStatus === 'vacant' ? { currentPatientToken: null } : {}),
      });
      toast({ type: 'info', title: `${room.name} marked ${newStatus}` });
    } catch (err) {
      toast({ type: 'error', title: 'Room update failed', description: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Exam Bays &amp; Bed Floor Plan
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Drag a waiting patient token onto an available bay, or click any bay for one-click assignment and sanitation status updates.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-semibold flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-green-700 dark:text-green-400">
            <span className="w-2.5 h-2.5 rounded-full bg-green-500" /> Available
          </span>
          <span className="inline-flex items-center gap-1.5 text-red-700 dark:text-red-400">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Occupied
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Cleaning
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-500" /> Blocked
          </span>
        </div>
      </div>

      {/* Draggable Waiting Strip */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Waiting Queue Ready for Bay Placement ({waitingPatients.length})</CardTitle>
            <CardDescription>Drag any token card below into a green Available bay</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {waitingPatients.length === 0 ? (
            <p className="text-xs text-slate-500">No waiting patients currently require bay placement.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {waitingPatients.map((p) => (
                <div
                  key={p.id}
                  draggable
                  onDragStart={() => setDraggedPatientId(p.id)}
                  onDragEnd={() => setDraggedPatientId(null)}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-teal-500 cursor-grab active:cursor-grabbing shadow-2xs"
                >
                  <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                    {p.displayToken}
                  </span>
                  <EsiBadge level={p.esiLevel} showLabel={false} />
                  <span className="text-[11px] text-slate-500 max-w-[140px] truncate">{p.chiefComplaint}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Floor Plan Grid */}
      {scopedRooms.length === 0 ? (
        <EmptyState icon={BedDouble} title="No exam bays configured for this unit" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {scopedRooms.map((room) => {
            const deptName = departments.find((d) => d.id === room.departmentId)?.code || 'ED';
            const isAvailable = room.status === 'vacant' || room.status === 'available';
            const occupant = patients.find((p) => p.assignedRoomId === room.id && p.status !== 'discharged');

            return (
              <div
                key={room.id}
                onDragOver={(e) => {
                  if (isAvailable) e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggedPatientId && isAvailable) {
                    assignPatientToRoom(draggedPatientId, room);
                  }
                }}
                className={`rounded-xl border-2 p-4 flex flex-col justify-between gap-3 transition-all ${
                  ROOM_STYLE[room.status] || ROOM_STYLE.vacant
                } ${draggedPatientId && isAvailable ? 'ring-2 ring-teal-500/40' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {deptName} · {room.type}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                      {room.name}
                    </h3>
                  </div>
                  <StatusBadge status={room.status} />
                </div>

                {room.status === 'occupied' ? (
                  <div className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-red-200 dark:border-red-900/50 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-slate-900 dark:text-white flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-red-600" />
                        {room.currentPatientToken || occupant?.displayToken || 'Occupied'}
                      </span>
                      {occupant && <EsiBadge level={occupant.esiLevel} showLabel={false} />}
                    </div>
                    {occupant && (
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                        {occupant.chiefComplaint}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="text-xs text-slate-500 dark:text-slate-400 py-2">
                    {isAvailable
                      ? 'Ready for immediate patient placement'
                      : room.status === 'cleaning'
                      ? 'Housekeeping sanitation in progress'
                      : 'Temporarily blocked by operations'}
                  </div>
                )}

                <div className="flex items-center gap-1.5 pt-2 border-t border-slate-200/70 dark:border-slate-800/80">
                  {isAvailable && (
                    <>
                      <Button size="xs" className="flex-1" onClick={() => setSelectedRoom(room)}>
                        <DoorOpen className="w-3 h-3" /> Place Patient
                      </Button>
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => handleRoomTransition(room, 'blocked')}
                        title="Block bay"
                      >
                        <Ban className="w-3 h-3" />
                      </Button>
                    </>
                  )}
                  {room.status === 'occupied' && occupant && (
                    <Button
                      size="xs"
                      variant="outline"
                      className="flex-1"
                      onClick={() => onStatusUpdate(occupant.id, { status: 'discharged' })}
                    >
                      Discharge → Cleaning
                    </Button>
                  )}
                  {(room.status === 'cleaning' || room.status === 'blocked') && (
                    <Button
                      size="xs"
                      variant="primary"
                      className="flex-1"
                      onClick={() => handleRoomTransition(room, 'vacant')}
                    >
                      <CheckCircle2 className="w-3 h-3" /> Mark Available
                    </Button>
                  )}
                  {room.status === 'occupied' && !occupant && (
                    <Button
                      size="xs"
                      variant="outline"
                      className="flex-1"
                      onClick={() => handleRoomTransition(room, 'cleaning')}
                    >
                      <Sparkles className="w-3 h-3" /> Release to Cleaning
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* One-Click Placement Modal */}
      <Modal
        open={Boolean(selectedRoom)}
        onClose={() => setSelectedRoom(null)}
        title={selectedRoom ? `Place Patient in ${selectedRoom.name}` : 'Place Patient'}
        description="Choose a waiting patient below to admit immediately."
      >
        {selectedRoom && (
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {waitingPatients.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">No waiting patients available.</p>
            ) : (
              waitingPatients.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => assignPatientToRoom(p.id, selectedRoom)}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-500 hover:bg-teal-50/40 dark:hover:bg-teal-950/30 flex items-center justify-between text-left transition-colors cursor-pointer"
                >
                  <div className="min-w-0 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                        {p.displayToken}
                      </span>
                      <EsiBadge level={p.esiLevel} showLabel={false} />
                    </div>
                    <div className="text-xs text-slate-500 truncate mt-0.5">{p.chiefComplaint}</div>
                  </div>
                  <span className="text-xs font-semibold text-teal-600 dark:text-teal-400 shrink-0">
                    Assign →
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}


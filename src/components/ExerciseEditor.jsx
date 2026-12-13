import { useState } from 'react'
import { Trash2, X } from 'lucide-react'
import { askConfirm } from '../dialog'

const field = 'mt-1 h-12 w-full rounded-xl border border-line bg-bg px-3 text-base outline-none focus:border-neon'

export default function ExerciseEditor({ exercise, onSave, onDelete, onClose }) {
  const [f, setF] = useState({ ...exercise })
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }))
  const valid = f.name.trim() && Number(f.sets) > 0 && Number(f.rest) >= 0

  return (
    <div>
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xl font-black">{exercise.isNew ? 'Nuevo ejercicio' : 'Editar ejercicio'}</h3>
          <button onClick={onClose} className="grid h-11 w-11 place-items-center rounded-xl bg-card2"><X /></button>
        </div>
        <div className="space-y-3">
          <label className="block text-xs uppercase text-zinc-400">Nombre
            <input className={field} value={f.name} onChange={(e) => set('name', e.target.value)} /></label>
          <label className="block text-xs uppercase text-zinc-400">Ángulo de banco / posición
            <input className={field} value={f.bench} placeholder="Banco 45°, De pie…" onChange={(e) => set('bench', e.target.value)} /></label>
          <div className="grid grid-cols-3 gap-3">
            <label className="block text-xs uppercase text-zinc-400">Series
              <input type="number" inputMode="numeric" className={field} value={f.sets} onChange={(e) => set('sets', e.target.value)} /></label>
            <label className="col-span-1 block text-xs uppercase text-zinc-400">Reps
              <input className={field} value={f.reps} placeholder="8-10" onChange={(e) => set('reps', e.target.value)} /></label>
            <label className="block text-xs uppercase text-zinc-400">Descanso (s)
              <input type="number" inputMode="numeric" className={field} value={f.rest} onChange={(e) => set('rest', e.target.value)} /></label>
          </div>
          <label className="block text-xs uppercase text-zinc-400">Nota de técnica (opcional)
            <textarea rows={3} className="mt-1 w-full rounded-xl border border-line bg-bg p-3 text-base normal-case outline-none focus:border-neon"
              value={f.note || ''} placeholder="Agarre, ángulo, cómo lo sientes mejor…" onChange={(e) => set('note', e.target.value)} /></label>
          <p className="text-xs text-zinc-500">Reps: rango "8-10", fijo "12", tiempo "40 seg" o "Al fallo". La progresión solo aplica a rangos/fijos.</p>
        </div>
        <div className="mt-5 flex gap-3">
          {!exercise.isNew && (
            <button onClick={async () => { if (await askConfirm('¿Eliminar este ejercicio de la rutina?', { confirmText: 'Eliminar', danger: true })) onDelete() }}
              className="grid h-14 w-14 place-items-center rounded-xl bg-red-950 text-red-400 active:scale-95"><Trash2 /></button>
          )}
          <button disabled={!valid} onClick={() => onSave({ ...f, sets: Math.max(1, parseInt(f.sets, 10)), rest: parseInt(f.rest, 10) || 0, name: f.name.trim() })}
            className="h-14 flex-1 rounded-xl bg-neon text-lg font-black text-black active:scale-[.98] disabled:opacity-40">Guardar</button>
        </div>
      </div>
    </div>
  )
}

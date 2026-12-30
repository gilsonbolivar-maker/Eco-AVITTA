import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import {
  APP_VERSION_LABEL,
  type ActivityArea,
  type MaterialType,
} from '../types';
import { validateNewActivity } from '../utils/dialMath';
import { generateId } from '../utils/storage';
import { LockGuideCards } from './LockGuideCards';

interface SettingsModalProps {
  activities: ActivityArea[];
  onAddActivity: (activity: ActivityArea) => void;
  onRemoveActivity: (id: string) => void;
  onClose: () => void;
}

type SettingsTab = 'activities' | 'device';

export const SettingsModal: React.FC<SettingsModalProps> = ({
  activities,
  onAddActivity,
  onRemoveActivity,
  onClose,
}) => {
  const [tab, setTab] = useState<SettingsTab>('activities');
  const [newName, setNewName] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [defaultMaterialType, setDefaultMaterialType] = useState<MaterialType | 'none'>('pdf');
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const validation = validateNewActivity(newName, activities);
    if (validation.valid === false) {
      setError(validation.error);
      return;
    }

    const created: ActivityArea = {
      id: generateId('area'),
      name: validation.name,
      subtitle:
        newSubtitle.trim() ||
        `Espaço dedicado para ${validation.name.toLowerCase()} com sua própria estante de materiais.`,
      defaultMaterialType,
      isCustom: true,
      createdAt: Date.now(),
    };

    onAddActivity(created);
    setNewName('');
    setNewSubtitle('');
    setFeedback(`"${created.name}" foi incluída no seletor.`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1d2921]/45 p-4 backdrop-blur-[2px]"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#cfc7b6] bg-[#faf7f0] text-[#1d2921] shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-[#e2dac9] px-6 py-4">
          <div>
            <h2 id="settings-modal-title" className="text-xl font-bold text-[#254d32]">
              Configurações
            </h2>
            <p className="text-xs text-[#516156]">
              AVITTA — Ecossistema · {APP_VERSION_LABEL}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#516156] transition-colors hover:bg-[#e7efe8] hover:text-[#1d2921]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex gap-2 border-b border-[#e2dac9] bg-[#f2ece1] px-6 py-3" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'activities'}
            onClick={() => setTab('activities')}
            className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              tab === 'activities'
                ? 'border border-[#4a7c59] bg-[#dcebe0] text-[#1c3d26]'
                : 'text-[#516156] hover:text-[#1d2921]'
            }`}
          >
            Atividades do seletor
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'device'}
            onClick={() => setTab('device')}
            className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              tab === 'device'
                ? 'border border-[#4a7c59] bg-[#dcebe0] text-[#1c3d26]'
                : 'text-[#516156] hover:text-[#1d2921]'
            }`}
          >
            Trava do celular e transparência
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'activities' ? (
            <div className="space-y-6">
              <form
                onSubmit={handleAdd}
                className="space-y-4 rounded-xl border border-[#d6decb] bg-[#f4efe4] p-5"
                noValidate
              >
                <h3 className="text-base font-semibold text-[#1d2921]">
                  Incluir nova atividade no seletor
                </h3>

                <div className="space-y-1.5">
                  <label htmlFor="new-activity-name" className="block text-sm font-medium text-[#2f3f34]">
                    Nome da atividade
                  </label>
                  <input
                    id="new-activity-name"
                    type="text"
                    value={newName}
                    onChange={(e) => {
                      setNewName(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Ex.: Escrever, Idiomas, Música, Trabalho..."
                    className="min-h-[48px] w-full rounded-xl border border-[#cfc7b6] bg-[#faf7f0] px-4 py-2.5 text-base text-[#1d2921] placeholder:text-[#7c8a80] focus:border-[#4a7c59] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="new-activity-subtitle" className="block text-sm font-medium text-[#2f3f34]">
                    Descrição curta (opcional)
                  </label>
                  <input
                    id="new-activity-subtitle"
                    type="text"
                    value={newSubtitle}
                    onChange={(e) => setNewSubtitle(e.target.value)}
                    placeholder="Ex.: Textos e referências para praticar todo dia"
                    className="min-h-[48px] w-full rounded-xl border border-[#cfc7b6] bg-[#faf7f0] px-4 py-2.5 text-base text-[#1d2921] placeholder:text-[#7c8a80] focus:border-[#4a7c59] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="new-activity-material-type" className="block text-sm font-medium text-[#2f3f34]">
                    Tipo de material mais usado nesta área
                  </label>
                  <select
                    id="new-activity-material-type"
                    value={defaultMaterialType}
                    onChange={(e) =>
                      setDefaultMaterialType(e.target.value as MaterialType | 'none')
                    }
                    className="min-h-[48px] w-full rounded-xl border border-[#cfc7b6] bg-[#faf7f0] px-4 py-2.5 text-base text-[#1d2921] focus:border-[#4a7c59] focus:outline-none"
                  >
                    <option value="pdf">Arquivo PDF do aparelho</option>
                    <option value="text">Texto colado</option>
                    <option value="video">Vídeo / Aula online</option>
                    <option value="link">Link de site</option>
                    <option value="none">Só relógio e notas</option>
                  </select>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-[#d8b768] bg-[#f8edd4] px-4 py-3 text-sm font-medium text-[#6b4c08]"
                  >
                    {error}
                  </p>
                )}

                {feedback && (
                  <p
                    role="status"
                    className="rounded-xl border border-[#9fc9a7] bg-[#dff0e2] px-4 py-3 text-sm font-medium text-[#1d4d2a]"
                  >
                    {feedback}
                  </p>
                )}

                <button
                  type="submit"
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#4a7c59] px-5 py-3 text-base font-bold text-[#faf7f0] transition-colors hover:bg-[#3d694b]"
                >
                  <Plus className="h-5 w-5" aria-hidden="true" />
                  <span>Incluir atividade</span>
                </button>
              </form>

              <div className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-base font-semibold text-[#1d2921]">
                    Atividades no seletor
                  </h3>
                  <span className="text-xs text-[#516156] tabular-nums">
                    {activities.length} áreas
                  </span>
                </div>

                <ul className="space-y-2.5">
                  {activities.map((act) => (
                    <li
                      key={act.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#dcd4c3] bg-[#f4efe4] px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-base font-semibold text-[#1d2921]">
                          {act.name}
                        </p>
                        <p className="truncate text-xs text-[#516156]">{act.subtitle}</p>
                      </div>

                      {activities.length > 2 ? (
                        <button
                          type="button"
                          aria-label={`Remover atividade "${act.name}"`}
                          onClick={() => onRemoveActivity(act.id)}
                          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-[#d4ccb9] bg-[#faf7f0] px-3 py-1.5 text-xs font-medium text-[#516156] transition-colors hover:border-[#c98b8b] hover:bg-[#faecec] hover:text-[#8c2d2d]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Remover</span>
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <LockGuideCards />
              <div className="space-y-2 rounded-xl border border-[#dcd4c3] bg-[#f4efe4] p-5">
                <h3 className="text-sm font-semibold text-[#1d2921]">
                  Transparência sobre o que o app faz
                </h3>
                <p className="text-sm leading-relaxed text-[#516156]">
                  O AVITTA não bloqueia notificações, não se sobrepõe a outros aplicativos e não vê qual aplicativo você abriu fora daqui. Tudo fica guardado apenas neste aparelho — quando você sai da sala, o app percebe e aplica a regra combinada.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

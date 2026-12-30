import React from 'react';
import { BookMarked, Settings } from 'lucide-react';
import { APP_VERSION_LABEL, type ActivityArea, type Material } from '../types';
import { RotaryActivityDial } from './RotaryActivityDial';

interface DialHomeViewProps {
  activities: ActivityArea[];
  selectedIndex: number;
  materials: Material[];
  onSelectIndex: (index: number) => void;
  onEnterArea: (area: ActivityArea) => void;
  onOpenSettings: () => void;
}

export const DialHomeView: React.FC<DialHomeViewProps> = ({
  activities,
  selectedIndex,
  materials,
  onSelectIndex,
  onEnterArea,
  onOpenSettings,
}) => {
  const selectedArea = activities[selectedIndex] ?? activities[0];
  const areaMaterialsCount = materials.filter(
    (m) => m.areaId === selectedArea?.id || (!m.areaId && selectedArea?.id === 'area-estudar')
  ).length;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-sm font-medium text-[#516156]">
            <span>AVITTA — Ecossistema</span>
            <span aria-hidden="true" className="mx-2 text-[#b8b09f]">
              ·
            </span>
            <span className="font-semibold text-[#3a6847]" data-testid="app-version">
              {APP_VERSION_LABEL}
            </span>
            <span aria-hidden="true" className="mx-2 text-[#b8b09f]">
              ·
            </span>
            <span>Tudo guardado só neste aparelho</span>
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#1d2921] [text-wrap:balance] sm:text-3xl">
            Escolha sua atividade no seletor
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-[#516156] sm:text-base">
            Gire o seletor para escolher o que vai fazer e toque no botão central{' '}
            <strong className="text-[#2f5d3e]">ENTRE</strong> para abrir a estante daquela área.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Abrir configurações"
          data-testid="settings-gear-button"
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#c9d7ca] bg-[#faf7f0] px-4 py-2.5 text-sm font-semibold text-[#1d2921] transition-colors hover:border-[#4a7c59] hover:bg-[#e7efe8] hover:text-[#1d3a26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a7c59] shrink-0"
        >
          <Settings className="h-5 w-5 text-[#4a7c59]" aria-hidden="true" />
          <span>Configurações</span>
        </button>
      </header>

      <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
        <section
          aria-label="Seletor do Ecossistema"
          className="flex flex-col items-center justify-center rounded-2xl border border-[#dcd4c3] bg-[#faf7f0]/90 px-4 py-6 sm:p-8 lg:col-span-7"
        >
          <RotaryActivityDial
            activities={activities}
            selectedIndex={selectedIndex}
            onSelectIndex={onSelectIndex}
            onEnterArea={onEnterArea}
          />
        </section>

        <aside className="space-y-5 lg:col-span-5">
          {selectedArea && (
            <div className="space-y-4 rounded-2xl border border-[#c5d6c7] bg-[#e9f1ea]/90 p-6">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#47604f]">
                  Área selecionada no seletor
                </p>
                <h2
                  data-testid="tuned-area-title"
                  className="text-2xl font-bold tracking-tight text-[#254d32]"
                >
                  {selectedArea.name}
                </h2>
                <p className="text-sm leading-relaxed text-[#334639]">
                  {selectedArea.subtitle}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-[#cde0cf] pt-4 text-sm text-[#435a4a]">
                <span className="inline-flex items-center gap-2">
                  <BookMarked className="h-4 w-4 text-[#4a7c59]" aria-hidden="true" />
                  <span>Materiais nesta estante</span>
                </span>
                <span className="font-semibold tabular-nums text-[#1d2921]">
                  {areaMaterialsCount}{' '}
                  {areaMaterialsCount === 1 ? 'item' : 'itens'}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-[#47604f]">
                Toque em <strong className="text-[#254d32]">ENTRE</strong> no centro do seletor para abrir o espaço de <strong>{selectedArea.name}</strong>, organizar sua estante e iniciar a sessão.
              </p>
            </div>
          )}

          <div className="space-y-2 rounded-2xl border border-[#dcd4c3] bg-[#faf7f0]/90 p-5">
            <h2 className="text-sm font-semibold text-[#1d2921]">
              Quer incluir outras atividades?
            </h2>
            <p className="text-sm leading-relaxed text-[#516156]">
              Toque na engrenagem <strong>Configurações</strong> acima para adicionar novas áreas ao seletor — cada uma ganha sua própria estante de materiais.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};

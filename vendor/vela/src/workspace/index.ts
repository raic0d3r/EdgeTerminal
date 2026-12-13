// vela/workspace — the multi-chart shell: a grid of ChartCells with stable identities,
// one shared data feed, an active cell, resizable splitters, and a layout registry
// (`registerLayout`) plugins extend like every other Vela registry.
export { VelaWorkspace } from './VelaWorkspace';
export type { VelaWorkspaceOptions, WorkspaceEventMap, WorkspaceScriptRun } from './VelaWorkspace';
export { ChartCell } from './ChartCell';
export type { CellSeed, CellBoot, CellChartDefaults, PooledCellState, CellNativeInfo } from './ChartCell';
export type { WorkspaceWidgetContext } from './context';
export { WorkspaceReplay, barClose, lastOpenClosedBy } from './WorkspaceReplay';
export type { WorkspaceReplayEventMap, WorkspaceReplayStartOptions, WorkspaceReplayHost } from './WorkspaceReplay';
export {
    registerLayout,
    unregisterLayout,
    layoutDefinition,
    layouts,
    registerBuiltinLayouts,
    gridStyles,
    activeAfterLayout,
    layoutForGrid,
    ensureLayout,
    layoutShape,
    GRID_PICKER_MAX,
} from './layouts';
export type { LayoutDefinition, LayoutRegistration, LayoutShape, TrackSizes } from './layouts';
export { evenTracks, resizeTracks, trackOffsets } from './splitters';
export { syncTargets, rangesWithin } from './sync';
export type { SyncKind, SyncSetting, SyncOptions } from './sync';
export { registerSidePanel, unregisterSidePanel, registerWidgetAction, unregisterWidgetAction } from '../widget/contributions';
// Extension seams for hosts that build a workspace: the registries must come from THIS
// bundle, or a plugin's own copy of them would stay empty.
export {
    registerNativeIndicator,
    unregisterNativeIndicator,
    getNativeIndicator,
    nativeIndicatorTypes,
    nativeIndicatorDescriptors,
} from '../core/native-indicators';
export type {
    NativeIndicator,
    NativeIndicatorContext,
    NativeIndicatorDescriptor,
    NativeIndicatorInfo,
    NativeIndicatorOutput,
} from '../core/native-indicators';
export { registerChartType, unregisterChartType, chartType, chartTypes } from '../chart-types/registry';
export type {
    ChartTypeDefinition,
    ChartTypeSettingsSection,
    SeriesDataEngine,
    SeriesDataEngineHost,
} from '../chart-types/registry';
export { registerRendererLayer, unregisterRendererLayer, rendererLayers } from '../renderers/native/layers';
export type {
    RendererLayerArgs,
    RendererLayerInstance,
    RendererLayerDefinition,
    BasePaintingModulation,
} from '../renderers/native/layers';
export type { InputSchema, InputValue, InputType } from '../core/model/inputs';
export type { SidePanelDescriptor, SidePanelHandle, SidePanelHeader, WidgetContext } from '../widget/contributions';
export { encodeState, decodeState, sanitizeState, memoryStorageAdapter } from './persist';
export type { WorkspaceState, CellState, ChartState, PanelsState, DrawingToolsState, WorkspaceStorage } from './persist';

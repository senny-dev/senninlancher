import type { ComponentType } from 'react';
import { StoreApp } from './StoreApp';
import { NotesApp } from './NotesApp';
import { CalcApp } from './CalcApp';
import { ClockApp } from './ClockApp';
import { TodoApp } from './TodoApp';
import { ConverterApp } from './ConverterApp';
import { PaintApp } from './PaintApp';
import { PaletteApp } from './PaletteApp';
import { JsonApp, CounterApp, Base64App } from './TextApps';
import { PasswordApp, PomodoroApp } from './UtilityApps';
import { SettingsApp } from './SettingsApp';
import { StudioApp } from './StudioApp';
import { FilesApp } from './FilesApp';
import { ImageViewer, TextViewer, MusicPlayer, VideoPlayer, PdfViewer } from './Viewers';
import { GalleryApp } from './GalleryApp';
import { CalendarApp } from './CalendarApp';
import { CameraApp } from './CameraApp';

export const APP_VIEWS: Record<string, ComponentType> = {
  store: StoreApp,
  notes: NotesApp,
  calc: CalcApp,
  clock: ClockApp,
  todo: TodoApp,
  converter: ConverterApp,
  paint: PaintApp,
  palette: PaletteApp,
  json: JsonApp,
  counter: CounterApp,
  password: PasswordApp,
  pomodoro: PomodoroApp,
  base64: Base64App,
  settings: SettingsApp,
  studio: StudioApp,
  files: FilesApp,
  gallery: GalleryApp,
  calendar: CalendarApp,
  camera: CameraApp,
  imageviewer: ImageViewer,
  textviewer: TextViewer,
  musicplayer: MusicPlayer,
  videoplayer: VideoPlayer,
  pdfviewer: PdfViewer,
};

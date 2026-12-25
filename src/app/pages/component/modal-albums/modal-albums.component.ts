import { Component, ElementRef, Input, NgZone, OnDestroy, ViewChild, AfterViewInit } from '@angular/core';
import { Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { DataService } from 'src/app/core/service/data.service';
import { Utils } from 'src/app/core/utilidades/util';

@Component({
  selector: 'app-modal-albums',
  templateUrl: './modal-albums.component.html',
  styleUrls: ['./modal-albums.component.css']
})
export class ModalAlbumsComponent implements AfterViewInit, OnDestroy {

  @ViewChild('gallery', { static: true }) gallery!: ElementRef<HTMLElement>;

  @Input() public name: any;
    @Input() public image: any;
     @Input() public type: any;
@Input() public sentence: any;
    
  loading: boolean = false;
  albums: any[] = [];
  albumInfoTemp: any = {};
  showForm: boolean = false;
  newAlbum: any = {};
  preview = '';
  search = '';
  errorMessage = '';

  stats = { percent: 0, total: 0, have: 0, missing: 0, completed: 0 };
  nearest: any = null;
  biggest: any = null;

  readonly filters = [
    { id: 'all', label: 'Todos' },
    { id: 'progress', label: 'En curso' },
    { id: 'done', label: 'Completos' },
    { id: 'new', label: 'Sin empezar' },
  ];
  filter = 'all';

  // Los id coinciden con el "type" que ya usa la app
  readonly tipos = [
    { id: 'Books', label: 'Libros' },
    { id: 'Movies', label: 'Películas' },
    { id: 'Series', label: 'Series' },
    { id: 'Animes', label: 'Anime' },
    { id: 'Games', label: 'Juegos' },
    { id: 'Music', label: 'Música' },
    { id: 'Other', label: 'Otros' },
  ];
  tipoFiltro = '';
  editing: any = null;

  // La galería no usa scroll: se pagina según el espacio disponible
  page = 0;
  cols = 4;
  rows = 2;
  private observer?: ResizeObserver;

  constructor(public modalService: NgbModal,public dataService: DataService,private router: Router, private zone: NgZone) { }
  

  ngOnInit() {
    this.loadAlbums();
  }


  ngAfterViewInit() {
    this.observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const small = window.innerWidth <= 760;
      const gap = 14;
      const cols = Math.max(1, Math.floor((width + gap) / ((small ? 100 : 145) + gap)));
      const rows = Math.max(1, Math.floor((height + gap) / ((small ? 170 : 240) + gap)));
      this.zone.run(() => {
        this.cols = cols;
        this.rows = rows;
      });
    });
    this.observer.observe(this.gallery.nativeElement);
  }

  ngOnDestroy() {
    this.observer?.disconnect();
  }

  closeModal() {
    this.modalService.dismissAll();
  }

  get albumsDelTipo(): any[] {
    return this.albums.filter(a => !this.tipoFiltro || (a.tipo || 'none') === this.tipoFiltro);
  }

  tipoLabel(id: string): string {
    return this.tipos.find(t => t.id === id)?.label ?? '';
  }

  setTipoFiltro(id: string) {
    this.tipoFiltro = id;
    this.page = 0;
    this.calcularStats();
  }

  editarTipo(album: any) {
    this.editing = album;
    this.showForm = false;
  }

  async guardarTipo(tipo: string) {
    const album = this.editing;
    if (!album || this.loading) {
      return;
    }

    try {
      this.loading = true;
      this.errorMessage = '';
      await this.dataService.updateAlbum(album.id, { tipo });
      album.tipo = tipo;
      this.editing = null;
      this.calcularStats();
    } catch (error) {
      console.error('Error al cambiar la categoría:', error);
      this.errorMessage = 'No se pudo guardar la categoría. Inténtalo de nuevo.';
    } finally {
      this.loading = false;
    }
  }

  get filteredAlbums(): any[] {
    const normalize = (text: string) =>
      (text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const term = normalize(this.search.trim());
    return this.albumsDelTipo.filter(album =>
      normalize(album.name).includes(term) && (this.filter === 'all' || this.estado(album) === this.filter));
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredAlbums.length / (this.cols * this.rows)));
  }

  get currentPage(): number {
    return Math.min(this.page, this.totalPages - 1);
  }

  get pageAlbums(): any[] {
    const size = this.cols * this.rows;
    return this.filteredAlbums.slice(this.currentPage * size, (this.currentPage + 1) * size);
  }

  goToPage(step: number) {
    this.page = this.currentPage + step;
  }

  setFilter(id: string) {
    this.filter = id;
    this.page = 0;
  }

  count(id: string): number {
    return id === 'all' ? this.albumsDelTipo.length : this.albumsDelTipo.filter(a => this.estado(a) === id).length;
  }

  estado(album: any): string {
    if (album.total && album.tiene === album.total) {
      return 'done';
    }
    return album.tiene ? 'progress' : 'new';
  }

  porcentaje(album: any): number {
    if (!album.total) {
      return 0;
    }
    // floor: solo muestra 100% cuando de verdad no falta ninguna
    return Math.floor((album.tiene / album.total) * 100);
  }

  private calcularStats() {
    const albums = this.albumsDelTipo;
    const total = albums.reduce((sum, a) => sum + a.total, 0);
    const have = albums.reduce((sum, a) => sum + a.tiene, 0);
    this.stats = {
      total,
      have,
      missing: total - have,
      percent: this.porcentaje({ total, tiene: have }),
      completed: this.count('done'),
    };
    this.nearest = albums
      .filter(a => this.estado(a) === 'progress')
      .sort((a, b) => (a.total - a.tiene) - (b.total - b.tiene))[0] ?? null;
    this.biggest = [...albums].filter(a => a.total).sort((a, b) => b.total - a.total)[0] ?? null;
  }

  async loadAlbums() {
    try {
      this.loading = true;
      this.errorMessage = '';
      const [albums, postales] = await Promise.all([
        this.dataService.getAlbums(),
        this.dataService.getAllInfoAlbums(),
      ]);
      albums.forEach((album: any) => {
        const propias = postales.filter(p => p['idAlbum'] === album.id);
        album.total = propias.length;
        album.tiene = propias.filter(p => p['watched']).length;
        album.image = 'data:image/jpg;base64,' + album.image;
      });
      this.albums = albums;
      this.calcularStats();
    } catch (error) {
      console.error('Error al cargar los álbumes:', error);
      this.errorMessage = 'No se pudieron cargar los álbumes. Cierra la ventana e inténtalo de nuevo.';
    } finally {
      this.loading = false;
    }
  }

  toggleForm() {
    this.showForm = !this.showForm;
    this.editing = null;
    // Al guardar desde un libro, película, etc., se propone esa categoría
    this.newAlbum = { tipo: this.tipos.some(t => t.id === this.type) ? this.type : '' };
    this.preview = '';
    this.errorMessage = '';
  }

  obtenerImagenAlbum(event: any) {
    const file: File | undefined = event.target.files[0];
    this.preview = '';
    delete this.newAlbum.image;
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => (this.preview = reader.result as string);
    reader.readAsDataURL(file);

    Utils.imageToByte(file).then((value: any) => {
      this.newAlbum.image = value;
    });
  }

  async saveAlbum() {
    const name = this.newAlbum.name?.trim();
    if (!name || !this.newAlbum.image || this.loading) {
      return;
    }

    try {
      this.loading = true;
      this.errorMessage = '';
      await this.dataService.createAlbum({ ...this.newAlbum, name });
      this.showForm = false;
      this.newAlbum = {};
      this.preview = '';
      await this.loadAlbums();
    } catch (error) {
      console.error('Error al crear el álbum:', error);
      this.errorMessage = 'No se pudo crear el álbum. Inténtalo de nuevo.';
    } finally {
      this.loading = false;
    }
  }

  selectAlbum(idAlbum: string) {
    if (this.sentence === 'save') {
      this.saveInfoAlbum(idAlbum);
    } else {
      this.navegarCollection(idAlbum);
    }
  }

  async saveInfoAlbum(idAlbum: string) {
    if (this.loading) {
      return;
    }

    try {
      this.loading = true;
      this.errorMessage = '';
      const image = await Utils.imageToByteFromUrl(this.image, this.type);

      this.albumInfoTemp = { id: idAlbum, name: this.name, image };
      await this.dataService.createinfoAlbums(this.albumInfoTemp);

      this.closeModal();
    } catch (error) {
      console.error('Error al guardar en el álbum:', error);
      this.errorMessage = 'No se pudo guardar en el álbum. Inténtalo de nuevo.';
    } finally {
      this.loading = false;
    }
  }

  navegarCollection(idAlbum: string) {
    this.router.navigate(['/AlbumInfo', idAlbum]);
    this.closeModal();
  }
}

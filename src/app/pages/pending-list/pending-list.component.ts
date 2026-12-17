import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { AnimeService } from 'src/app/core/service/anime.service';
import { DataService } from 'src/app/core/service/data.service';
import { GameService } from 'src/app/core/service/game.service';
import { LibrosService } from 'src/app/core/service/libros.service';
import { MovieService } from 'src/app/core/service/movie.service'; import { MusicService } from 'src/app/core/service/music.service';
import { RecoService } from 'src/app/core/service/recomendacion.service';
import { ReviewSidebarService } from 'src/app/core/service/review-sidebar.service';
import { SeriesService } from 'src/app/core/service/series.service';
import { ModalComponent } from '../component/modal/modal.components';
import { Utils } from 'src/app/core/utilidades/util';

@Component({
  selector: 'app-pending-list',
  templateUrl: './pending-list.component.html',
  styleUrls: ['./pending-list.component.css']
})
export class PendingListComponent implements OnInit {
  dataOriginal: any[] = [];

  data: any[] = [];
  resultFilter: any[] = [];
  categories: any[] = [];
  type: string = "";
  loading: boolean = false;
  opTipos: string[][] = [];
  opKind: string[] = [];
  stars: boolean[] = Array(5).fill(false);
  resultCount: any = 0;
  isListView = true;
  introVisible: boolean= true;
  actualYear: number = 0;
  viewData: any[] = [];
  selectedItem: string = '';
  selectedData: any = []; 
  listSeason: any[] = [];
  listSeasonActivate: boolean = false;
  searchText: string = '';

  // ---------- Calendario ----------
  viewMode: 'list' | 'calendar' = 'list';
  calYear: number = new Date().getFullYear();
  monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  planMap: any[][] = [];

  monthDialogOpen: boolean = false;
  dialogMonth: number = 1;
  dialogTab: 'pending' | 'new' = 'pending';
  pickSearch: string = '';
  pickCategory: string = 'all';
  newName: string = '';
  newType: string = 'Games';
  newImage: string = '';
  savingPlan: boolean = false;

  planItem: any = null;     // obra para la que se elige mes desde la lista
  planYear: number = new Date().getFullYear();

  categoryList = [
    { key: 'Animes', label: 'Animes', icon: 'anime.png' },
    { key: 'Movies', label: 'Movies', icon: 'movie.png' },
    { key: 'Series', label: 'Shows', icon: 'show.png' },
    { key: 'Books', label: 'Books', icon: 'book.png' },
    { key: 'Games', label: 'Games', icon: 'game.png' },
    { key: 'Music', label: 'Music', icon: 'music.png' }
  ];

  constructor(private recoService: RecoService,
    private router: Router,  public modalService: NgbModal,
    private dataService: DataService,private reviewSidebar: ReviewSidebarService,
    private musicService: MusicService, private libroService: LibrosService, private juegosService: GameService, private animeService: AnimeService, private movieService: MovieService, private serieServicio: SeriesService
  ) {
    this.opTipos = [
      ["Accion", "Terror", "Comedia", "Animacion", "Musical", "Romance", "Triller", "Fantasia", "No Ficcion", "Ficcion"],
      ["lightcoral", "gray", "blue", "green", "yellow", "Pink", "White", "lightYellow", "lightblue", "Purple"] // Colores correspondientes
    ];
    this.opKind =["Novel", "Short story", "Light novel", "Anthology", "Graphic novel", "Manga", "Comic"];
  }


  ngOnInit(): void {
    this.actualYear = new Date().getFullYear();
    this.getReco();
    this.goHome('Home');
    
  }

  toggleView() {
    this.isListView = !this.isListView;
  }

  goHome(message: any){
    this.selectedItem = message;
    this.introVisible=true;
    this.isListView=true;
    this.searchText = '';
    this.viewMode = 'list';

    this.viewDataList(this.dataOriginal);
  }

  async loadData(message: any) {
    this.introVisible=false;
    this.searchText = '';
    this.viewMode = 'list';
    this.type = message;
    this.selectedItem = message;

    if (message === 'Animes') {
      this.data = [];
      for (let index = 0; index < this.dataOriginal.length; index++) {
        if (this.dataOriginal[index].type == "Animes") {
          this.data.push(this.dataOriginal[index]);
        }
      }
    }

    if (message === 'Movies') {
      this.data = [];
      for (let index = 0; index < this.dataOriginal.length; index++) {
        if (this.dataOriginal[index].type == "Movies") {
          this.data.push(this.dataOriginal[index]);
        }
      }
    }
    if (message === 'Games') {
      this.data = [];
      for (let index = 0; index < this.dataOriginal.length; index++) {
        if (this.dataOriginal[index].type == "Games") {
          this.data.push(this.dataOriginal[index]);
        }
      }
    }

    if (message === 'Series') {
      this.data = [];
      for (let index = 0; index < this.dataOriginal.length; index++) {
        if (this.dataOriginal[index].type == "Series") {
          this.data.push(this.dataOriginal[index]);
        }
      }
    }

    if (message === 'Books') {
      this.data = [];
      for (let index = 0; index < this.dataOriginal.length; index++) {
        if (this.dataOriginal[index].type == "Books") {
          this.data.push(this.dataOriginal[index]);
        }
      }
    }

    if (message === 'Music') {
      this.data = [];
      for (let index = 0; index < this.dataOriginal.length; index++) {
        if (this.dataOriginal[index].type == "Music") {
          this.data.push(this.dataOriginal[index]);
        }
      }
    }

    this.loadCategories(message);
    this.orderData();
    this.resultFilter = this.data;
    this.filterSeaon();
    this.resultCount = this.resultFilter.length;

   
  }


  async loadCategories(message: any) {
    var categoriesTemp: any[] = [];
    this.listSeasonActivate = false;
    if (message === 'Series' || message === 'Movies') { 
      this.categories = await this.serieServicio.getCategoriesShow();
    } else if (message === 'Animes') {     
      this.categories = await this.animeService.getCategoriesAnime();
    } else if (message === 'Games') {
      this.categories = await this.juegosService.getCategoriesGame();
    } else if (message === 'Books') {    
      this.categories = await this.libroService.getCategoriesBook();
    } else if (message === 'Music') {
    //  this.data = await this.loadDataForType(this.musicService.getMusic());
    }


}

  viewDataList(dataTotal: any){
    this.viewData = [];

    for (let index = 0; index < dataTotal.length; index++) {
      if(dataTotal[index].liked == true){
        this.viewData.push(dataTotal[index]);
        console.log(this.viewData);
      }
    }
    this.resultCount = this.viewData.length;
  }


  orderData() {
    this.data.sort((a: any, b: any) => {
      if (a.liked && !b.liked) {
        return -1;
      } else if (!a.liked && b.liked) {
        return 1;
      } else {
        return 0;
      }
    });
  }


  async getReco() {
    try {
      this.loading = true;
      this.dataOriginal = await this.recoService.getReco();
      this.dataOriginal.forEach((element: any) => {
        element.image = element.image ? 'data:image/jpg;base64,' + element.image : '';
      });
      this.rebuildPlans();
      this.viewDataList(this.dataOriginal);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      this.loading = false;
    }
  }


  // ---------- Calendario: planear que hacer cada mes ----------
  openCalendar() {
    this.viewMode = 'calendar';
    this.rebuildPlans();
  }

  changeYear(delta: number) {
    this.calYear += delta;
    this.rebuildPlans();
  }

  monthKey(month: number, year: number = this.calYear): string {
    return year + '-' + String(month).padStart(2, '0');
  }

  // Agrupa lo planeado de cada mes del año que se esta viendo
  rebuildPlans() {
    this.planMap = [];
    for (let m = 1; m <= 12; m++) {
      const key = this.monthKey(m);
      this.planMap[m] = this.dataOriginal
        .filter(d => d.plannedMonth === key)
        .sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name));
    }
  }

  isCurrentMonth(month: number): boolean {
    const now = new Date();
    return this.calYear === now.getFullYear() && month === now.getMonth() + 1;
  }

  planLabel(key: string): string {
    const [year, month] = (key ?? '').split('-');
    const name = this.monthNames[Number(month) - 1] ?? '';
    return name ? name.substring(0, 3) + ' ' + year : '';
  }

  catLabel(type: string): string {
    const labels: any = { Animes: 'Anime', Movies: 'Película', Series: 'Serie', Books: 'Libro', Games: 'Juego', Music: 'Música' };
    return labels[type] ?? type;
  }

  get plannedTotal(): number {
    return this.dataOriginal.filter(d => !!d.plannedMonth).length;
  }

  // ---------- Ventana de un mes ----------
  openMonth(month: number) {
    this.dialogMonth = month;
    this.dialogTab = 'pending';
    this.pickSearch = '';
    this.pickCategory = 'all';
    this.newName = '';
    this.newImage = '';
    this.monthDialogOpen = true;
  }

  // Pendientes que aun no estan en este mes (primero los que no tienen fecha)
  get pickList(): any[] {
    const key = this.monthKey(this.dialogMonth);
    const text = this.pickSearch.trim().toLowerCase();
    return this.dataOriginal
      .filter(d => d.plannedMonth !== key)
      .filter(d => this.pickCategory === 'all' || d.type === this.pickCategory)
      .filter(d => !text || (d.name ?? '').toLowerCase().includes(text))
      .sort((a, b) => (a.plannedMonth ? 1 : 0) - (b.plannedMonth ? 1 : 0) || a.name.localeCompare(b.name));
  }

  async assign(item: any, key: string) {
    try {
      await this.recoService.updatePlan(item.id, key);
      item.plannedMonth = key;
      this.rebuildPlans();
    } catch (error) {
      console.error("Error al planear:", error);
    }
  }

  async unassign(item: any) {
    await this.assign(item, '');
  }

  onCoverSelected(event: any) {
    const file = event.target.files[0];
    if (!file) {
      return;
    }
    Utils.imageToByte(file).then((value: any) => {
      this.newImage = value;
    });
  }

  // Agrega una obra que no esta en tus pendientes (por ejemplo, un juego que aun no se estrena)
  async addUpcoming() {
    const name = this.newName.trim();
    if (!name) {
      return;
    }

    try {
      this.savingPlan = true;
      const plannedMonth = this.monthKey(this.dialogMonth);
      const id = await this.recoService.createUpcoming({ name, type: this.newType, image: this.newImage, plannedMonth });
      this.dataOriginal.push({
        id, name, type: this.newType, plannedMonth,
        image: this.newImage ? 'data:image/jpg;base64,' + this.newImage : '',
        liked: false, upcoming: true, visible: true
      });
      this.newName = '';
      this.newImage = '';
      this.rebuildPlans();
      this.dialogTab = 'pending';
    } catch (error) {
      console.error("Error al agregar:", error);
    } finally {
      this.savingPlan = false;
    }
  }

  // ---------- Elegir mes desde una tarjeta de la lista ----------
  openPlan(item: any) {
    this.planItem = item;
    const key: string = item.plannedMonth || '';
    this.planYear = key ? Number(key.split('-')[0]) : new Date().getFullYear();
  }

  async choosePlanMonth(month: number) {
    if (this.planItem) {
      await this.assign(this.planItem, this.monthKey(month, this.planYear));
      this.planItem = null;
    }
  }

  async clearPlan() {
    if (this.planItem) {
      await this.unassign(this.planItem);
      this.planItem = null;
    }
  }

  // Marca (o desmarca) una obra como proxima de su categoria; solo puede haber una
  async toggleLike(dataLiked: any, dataTemp: any, forceOn: boolean = false) {
    const wasLiked = dataLiked.liked === true;

    for (let index = 0; index < this.data.length; index++) {
      if (this.data[index].liked == true) {
        this.data[index].liked = false;
        await this.recoService.updateReco(this.data[index].id, false);
      }
    }

    dataLiked.liked = forceOn ? true : !wasLiked;
    await this.recoService.updateReco(dataLiked.id, dataLiked.liked);
  }

  confirmDelete(movie: any) {
    if (confirm('¿Eliminar "' + movie.name + '" de pendientes?')) {
      this.deleteReco(movie);
    }
  }


  async deleteReco(recoTemp: any) {


try {
      this.loading = true;
      await this.recoService.deleteReco(recoTemp.id);

      const indexToRemove = this.data.findIndex(item => item.id === recoTemp.id);

      if (indexToRemove !== -1) {
        this.data.splice(indexToRemove, 1);
      }

     

    } catch (error) {

    } finally {
      this.loading = false; 
      this.getReco();
      //this.getReco();

    }

  }


  navegarAComponenteDestino(data: String) {
    this.dataService.typeData = data;
    this.router.navigate(['/Workplace']);
  }


  getFormattedDate(date: Date): string {
    const day = date.getDate();
    const month = date.getMonth() + 1;
    const year = date.getFullYear();

    return `${year}-${month}-${day}`;
  }


  async save(data: any) {

    var dataTemp: any = { ...data };
    dataTemp.date = this.getFormattedDate(new Date);

    try {
      dataTemp.image = dataTemp.image.split('base64,')[1];
      if (this.type == "Animes") {
        await this.animeService.createAnimes(dataTemp);
      }
      if (this.type == "Movies") {
        await this.movieService.createMovies(dataTemp);
      }
      if (this.type == "Series") {
        await this.serieServicio.createSeries(dataTemp);
      }
      if (this.type == "Games") {
        await this.juegosService.createGames(dataTemp);
      }
      if (this.type == "Books") {
        console.log(dataTemp);
        await this.libroService.createBook(dataTemp);
      }
      if (this.type == "Music") {
        await this.musicService.createMusic(dataTemp);
      }
      this.deleteReco(data);
      this.navegarAComponenteDestino(this.type);

    } catch (error) {
      console.error("Error al guardar el libro:", error);
    }
  }


  rate(data: any, score: number) {
    data.score = score;
  }

  chooseData(dataTemp: any[]): Promise<number> {
    return new Promise<number>((resolve) => {
      let count = 0;
      let randomIndex = 0;
      const usedIndices: Set<number> = new Set();
      this.selectedData = [];

      const audio = new Audio('assets/music/8bit.mp3');
    
      // Reproducir la música al inicio
      audio.play();
  
      const interval = setInterval(() => {
        if (count >= 5 || usedIndices.size === dataTemp.length) {
          clearInterval(interval); 
          resolve(randomIndex); 
          audio.pause();
          return;
        }
  
        do {
          randomIndex = Math.floor(Math.random() * dataTemp.length);
        } while (usedIndices.has(randomIndex)); 
  
        usedIndices.add(randomIndex);
        this.selectedData = dataTemp[randomIndex];
        console.log('Índice generado:', randomIndex);
        count++;
      }, 500); 
    });
  }

  async getRandomItem(): Promise<void> {
   const randomIndex = await this.chooseData(this.data);
   this.toggleLike(this.data[randomIndex], this.data, true);
  }

   async addListSeason(dataTemp: any){
    console.log(dataTemp.id)
    dataTemp.season = true;
    this.filterSeaon();
    await this.recoService.updateSeason(dataTemp.id, dataTemp.season);

  }

  changeList(){
   
    this.listSeasonActivate = !this.listSeasonActivate;
   /* if(this.listSeasonActivate==true){
      this.data = this.listSeason;
    }else{
      this.data = this.dataOriginal;
    }*/
  this.filterSeaon();

  }

  filterSeaon(){
    const text = this.searchText.trim().toLowerCase();
    this.resultFilter = this.data.filter(d =>
      (this.listSeasonActivate ? d.season === true : d.season !== true) &&
      (!text || (d.name ?? '').toLowerCase().includes(text))
    );
    this.resultCount = this.resultFilter.length;
  }

  onSearch() {
    this.filterSeaon();
  }

  // Cantidad de pendientes de una categoria
  count(type: string): number {
    return this.dataOriginal.filter(d => d.type === type).length;
  }

  // Obra elegida como proxima (con el dado) en una categoria
  nextPick(type: string): any {
    return this.dataOriginal.find(d => d.type === type && d.liked === true);
  }

 /* applyFilters() {
    this.resultFilter = this.data
      .filter(item => this.listSeasonActivate === false || item.season === true);

    this.resultCount = this.resultFilter.length;
  }*/

    openReviewSidebar(datatemp: any) {
    this.reviewSidebar.open('', text => {
      datatemp.review = text;
    });
  }

  openModal(infoData: any) {
    const modalRef = this.modalService.open(ModalComponent, { centered: true });
    modalRef.componentInstance.data = infoData;
    modalRef.componentInstance.type = infoData.type || this.type;
    modalRef.componentInstance.pendiente = true;

    modalRef.componentInstance.accion.subscribe((resp: boolean) => {

    if(resp){
      this.deleteReco(infoData);
    }

  });
  }

}

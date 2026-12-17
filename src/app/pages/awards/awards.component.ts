import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AnimeService } from 'src/app/core/service/anime.service';
import { AwardsService } from 'src/app/core/service/awards.service';
import { GameService } from 'src/app/core/service/game.service';
import { LibrosService } from 'src/app/core/service/libros.service';
import { MovieService } from 'src/app/core/service/movie.service';
import { MusicService } from 'src/app/core/service/music.service';
import { ProfileService } from 'src/app/core/service/profile.service';
import { SeriesService } from 'src/app/core/service/series.service';

@Component({
  selector: 'app-awards',
  templateUrl: './awards.component.html',
  styleUrls: ['./awards.component.css']
})
export class AwardsComponent implements OnInit, OnDestroy {

  // Un premio inventado por categoria
  categories = [
    { key: 'Games', label: 'Juegos', award: 'GOTY', full: 'Game of the Year', icon: 'uil-dice-five' },
    { key: 'Books', label: 'Libros', award: 'BOTY', full: 'Book of the Year', icon: 'uil-book-open' },
    { key: 'Movies', label: 'Películas', award: 'MOTY', full: 'Movie of the Year', icon: 'uil-film' },
    { key: 'Series', label: 'Series', award: 'SOTY', full: 'Show of the Year', icon: 'uil-tv-retro' },
    { key: 'Animes', label: 'Animes', award: 'AOTY', full: 'Anime of the Year', icon: 'uil-play-circle' },
    { key: 'Music', label: 'Música', award: 'DOTY', full: 'Disc of the Year', icon: 'uil-music' }
  ];

  selected: string = 'Games';
  currentYear: number = new Date().getFullYear();
  windowEnd: number = new Date().getFullYear();

  awards: any = {};
  covers: any = {};
  loading: boolean = false;

  // Si viene /Awards/:uid se muestran los premios de tu amigo (solo lectura)
  viewUid: string | null = null;
  ownerName: string = '';

  // Ventana para elegir la obra ganadora
  pickerOpen: boolean = false;
  pickerYear: number = 0;
  pickerLoading: boolean = false;
  pickerItems: any[] = [];
  onlyYear: boolean = true;
  search: string = '';

  constructor(private route: ActivatedRoute, private router: Router, private awardsService: AwardsService, private profileService: ProfileService, private animeService: AnimeService, private movieService: MovieService, private seriesService: SeriesService, private libroService: LibrosService, private gameService: GameService, private musicService: MusicService) {
  }

  ngOnInit(): void {
    this.viewUid = this.route.snapshot.paramMap.get('uid');
    this.init();
  }

  ngOnDestroy(): void {
    if (this.viewUid) {
      this.profileService.restoreColor();
    }
  }

  async init() {
    try {
      this.loading = true;
      if (this.viewUid) {
        const profile = await this.profileService.loadProfileOf(this.viewUid);
        this.ownerName = profile.username;
        this.profileService.previewColor(profile.color);
      }
      this.awards = await this.awardsService.getAwards(this.viewUid ?? undefined);
      await this.loadCovers();
    } catch (error) {
      console.error("Error al cargar los premios:", error);
    } finally {
      this.loading = false;
    }
  }

  get cat(): any {
    return this.categories.find(c => c.key === this.selected);
  }

  // 10 años visibles (del mas reciente al mas antiguo)
  get years(): number[] {
    return Array.from({ length: 10 }, (_, i) => this.windowEnd - i);
  }

  award(year: number): any {
    return this.awards?.[this.selected]?.[String(year)];
  }

  cover(year: number): string {
    return this.covers[this.selected + '-' + year] ?? '';
  }

  selectCategory(key: string) {
    this.selected = key;
    this.loadCovers();
  }

  prevWindow() {
    this.windowEnd -= 10;
    this.loadCovers();
  }

  nextWindow() {
    this.windowEnd = Math.min(this.currentYear, this.windowEnd + 10);
    this.loadCovers();
  }

  // Portadas de los premios visibles que aun no se han pedido
  async loadCovers() {
    const pending = this.years.filter(y => this.award(y) && !this.covers[this.selected + '-' + y]);
    const category = this.selected;
    await Promise.all(pending.map(async year => {
      try {
        const image = await this.awardsService.getCover(category, this.award(year).id);
        if (image) {
          this.covers[category + '-' + year] = 'data:image/jpg;base64,' + image;
        }
      } catch (error) {
        console.error("Error al cargar la portada del premio:", error);
      }
    }));
  }

  // ---------- Elegir ganador ----------
  async openPicker(year: number) {
    if (this.viewUid) {
      return;
    }

    this.pickerYear = year;
    this.pickerOpen = true;
    this.pickerItems = [];
    this.search = '';
    this.onlyYear = true;
    this.pickerLoading = true;

    try {
      const items = await this.getItems(this.selected);
      this.pickerItems = items.map((i: any) => ({
        id: i.id,
        name: i.name ?? '',
        image: i.image,
        score: Number(i.score) || 0,
        year: this.yearOf(i.date)
      }));
      // Si ese año no tiene obras, se muestran todas
      if (!this.pickerItems.some(i => i.year === year)) {
        this.onlyYear = false;
      }
    } catch (error) {
      console.error("Error al cargar las obras:", error);
    } finally {
      this.pickerLoading = false;
    }
  }

  get filteredPicker(): any[] {
    const text = this.search.trim().toLowerCase();
    return this.pickerItems
      .filter(i => (!this.onlyYear || i.year === this.pickerYear) && (!text || i.name.toLowerCase().includes(text)))
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  }

  async choose(item: any) {
    const category = this.selected;
    const year = this.pickerYear;
    try {
      await this.awardsService.setAward(category, year, { id: item.id, name: item.name });
      this.awards[category] = { ...(this.awards[category] ?? {}), [String(year)]: { id: item.id, name: item.name } };
      this.covers[category + '-' + year] = 'data:image/jpg;base64,' + item.image;
      this.pickerOpen = false;
    } catch (error) {
      console.error("Error al guardar el premio:", error);
    }
  }

  async removeAward() {
    const category = this.selected;
    const year = this.pickerYear;
    try {
      await this.awardsService.removeAward(category, year);
      const copy = { ...(this.awards[category] ?? {}) };
      delete copy[String(year)];
      this.awards[category] = copy;
      delete this.covers[category + '-' + year];
      this.pickerOpen = false;
    } catch (error) {
      console.error("Error al quitar el premio:", error);
    }
  }

  private async getItems(category: string): Promise<any[]> {
    switch (category) {
      case 'Animes': return this.animeService.getAnimes();
      case 'Movies': return this.movieService.getMovies();
      case 'Series': return this.seriesService.getSeries();
      case 'Books': return this.libroService.getBook();
      case 'Games': return this.gameService.getGames();
      default: return this.musicService.getMusic();
    }
  }

  // Acepta "2026-09-27" y "27-09-2026"
  private yearOf(value: any): number {
    const text = String(value ?? '');
    let m = text.match(/^(\d{4})-/);
    if (m) { return +m[1]; }
    m = text.match(/^(\d{1,2})-(\d{1,2})-(\d{4})/);
    if (m) { return +m[3]; }
    const date = new Date(text);
    return isNaN(date.getTime()) ? 0 : date.getFullYear();
  }

  goProfile() {
    this.router.navigate(this.viewUid ? ['/Profile', this.viewUid] : ['/Profile']);
  }

}

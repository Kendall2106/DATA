import { Injectable, inject } from '@angular/core';
import { Firestore, deleteField, doc, getDoc, setDoc, updateDoc } from '@angular/fire/firestore';
import { AuthService } from './auth.service';

// Premios por año: se guardan en el perfil como { categoria: { año: { id, name } } }
@Injectable({
  providedIn: 'root'
})
export class AwardsService {
  private firestore: Firestore = inject(Firestore);
  private authService = inject(AuthService);

  private collections: any = {
    Animes: 'animes',
    Movies: 'movies',
    Series: 'series',
    Books: 'books',
    Games: 'games',
    Music: 'music'
  };

  async getAwards(userId?: string): Promise<any> {
    const uid = userId ?? await this.authService.getUid();
    const snapshot = await getDoc(doc(this.firestore, `profiles/${uid}`));
    return snapshot.exists() ? (snapshot.data()['awards'] ?? {}) : {};
  }

  async setAward(category: string, year: number, item: { id: string, name: string }): Promise<void> {
    const uid = await this.authService.getUid();
    await setDoc(doc(this.firestore, `profiles/${uid}`),
      { userId: uid, awards: { [category]: { [String(year)]: { id: item.id, name: item.name } } } },
      { merge: true });
  }

  async removeAward(category: string, year: number): Promise<void> {
    const uid = await this.authService.getUid();
    await updateDoc(doc(this.firestore, `profiles/${uid}`), { [`awards.${category}.${year}`]: deleteField() });
  }

  // Portada de la obra premiada (se pide aparte para no inflar el perfil)
  async getCover(category: string, id: string): Promise<string> {
    const collectionName = this.collections[category];
    if (!collectionName) {
      return '';
    }
    const snapshot = await getDoc(doc(this.firestore, `${collectionName}/${id}`));
    return snapshot.exists() ? (snapshot.data()['image'] ?? '') : '';
  }
}

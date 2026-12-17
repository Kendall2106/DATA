import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Firestore, addDoc, collection, deleteDoc, doc, getDocs, updateDoc, query, where } from '@angular/fire/firestore';
import { AuthService } from './auth.service';
import { Game } from '../model/game.model';

@Injectable({
  providedIn: 'root'
})
export class RecoService {
  private xmlUrl = 'assets/data/games.xml'; // Ruta al archivo XML, ajusta según tu estructura de carpetas

  firestore: Firestore = inject(Firestore);
  private authService = inject(AuthService);

  constructor(private http: HttpClient) {}

  async getReco(): Promise<any> {
    const acollection = collection(this.firestore,'recomendacion');
    const uid = await this.authService.getUid();
    const querySnapshot = await getDocs(query(acollection, where('userId', '==', uid)));
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }

  async createReco(reco: any, tipo:any){
    const acollection = collection(this.firestore,'recomendacion');
    const uid = await this.authService.getUid();
    if(tipo == 'Books'){
      addDoc(acollection,{
        'userId' : uid,
        'name' : reco.name,
        'date' : reco.date,
        'image' : reco.image,
        'visible' : true,
        'liked' : false,
        'type' : tipo,
        'releaseDate' : reco.releaseDate,
        'randomData' : reco.randomData,
        'author': reco.author
    });
    }else{
      addDoc(acollection,{
        'userId' : uid,
        'name' : reco.name,
        'date' : reco.date,
        'image' : reco.image,
        'visible' : true,
        'liked' : false,
        'type' : tipo,
        'releaseDate' : reco.releaseDate,
        'randomData' : reco.randomData,
    });
    }

  }

  async updateReco(documentId: string, season: boolean): Promise<void> {
    const documentRef = doc(this.firestore, `recomendacion/${documentId}`);
    await updateDoc(documentRef, { liked: season });
  }

  // Mes en que piensas hacerlo, con formato "2026-06" (vacio = sin fecha)
  async updatePlan(documentId: string, plannedMonth: string): Promise<void> {
    const documentRef = doc(this.firestore, `recomendacion/${documentId}`);
    await updateDoc(documentRef, { plannedMonth: plannedMonth });
  }

  // Obra que todavia no se estrena (o que no esta en tus pendientes): se agrega directo al calendario
  async createUpcoming(data: { name: string, type: string, image: string, plannedMonth: string }): Promise<string> {
    const acollection = collection(this.firestore,'recomendacion');
    const uid = await this.authService.getUid();
    const ref = await addDoc(acollection,{
      'userId' : uid,
      'name' : data.name,
      'date' : '',
      'image' : data.image,
      'visible' : true,
      'liked' : false,
      'type' : data.type,
      'releaseDate' : '',
      'randomData' : '',
      'upcoming' : true,
      'plannedMonth' : data.plannedMonth
    });
    return ref.id;
  }

  async updateSeason(documentId: string, season: boolean): Promise<void> {
    const documentRef = doc(this.firestore, `recomendacion/${documentId}`);
    await updateDoc(documentRef, { season: season });
  }

  async deleteReco(documentId: string): Promise<void> {
    const documentRef = doc(this.firestore, `recomendacion/${documentId}`);
    await deleteDoc(documentRef);
  }
}
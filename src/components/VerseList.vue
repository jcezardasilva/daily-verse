<template>
<div class="vw-100">
    <div class="container d-flex justify-content-center">
        <div class="parameter ms-1 me-1">
            <label>Data Inicial</label>
            <input type="date" class="form-control" v-model="dateValue">
        </div>
        <div class="parameter ms-1 me-1">
            <label>Quantidade</label>
            <input type="number" class="form-control" @input="setQtd" placeholder="6" value="6">
        </div>
        <div class="mt-4 ms-1 me-1">
            <button @click="get" class="btn btn-secondary">
                Gerar
            </button>
        </div>
        <div class="mt-4 ms-1 me-1">
            <button @click="inputFile = !inputFile" class="btn btn-secondary">
                Importar
            </button>
        </div>
        <div class="mt-4 ms-1 me-1">
            <button @click="download" class="btn btn-secondary">
                Exportar
            </button>
        </div>
    </div>
    
    <div class="container d-flex justify-content-center" v-if="inputFile">
        <div class="mb-3 w-50">
            <label for="formFile" class="form-label">Selecionar Arquivo</label>
            <input class="form-control" type="file" id="formFile" @change="upload">
        </div>
    </div>
    
    <div class="verses d-flex flex-wrap w-100 justify-content-center">
        <VerseCard class="verse" v-for="(item,index) in verses" :key="index" :text="item.text" :source="item.source" :date="item.date"/>
    </div>
    
</div>
</template>

<script lang="ts">
import { getVerses } from '../core/verseService';
import { Verse } from '../typings/types';
import VerseCard from './VerseCard.vue';
export default {
    name: "VersList",
    data() {
        return {
            verses: new Array<Verse>(),
            qtd: 6,
            inputFile: false,
            dateValue: ""
        };
    },
    mounted(){
        this.dateValue = this.toISOStringDate(this.getNextMonday(new Date()));
    },
    methods: {
        async get() {
            const verses = await getVerses(this.qtd);
            this.verses = verses.map((verse,index) => {
                verse.date = this.addDays(new Date(this.dateValue),index);
                return verse;
            });
        },
        download() {
            var dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(this.verses));
            var a = document.createElement("a");
            a.setAttribute("href",dataStr);
            a.setAttribute("download", "verses.json");
            a.click();
        },
        upload(event: any){
            var reader = new FileReader();
            reader.onload = (event: any)=>{
                this.verses = JSON.parse(event.target.result);
            };
            reader.readAsText(event.target.files[0]);
        },
        setQtd(event:Event){
            const {target} = event;
            this.qtd = parseInt((target as HTMLInputElement).value);
        },
        getNextMonday(date: Date) : Date{
            if(date.getDay()==1)
            {
                return date;
            }
            return this.getNextMonday(this.addDays(date,1));
        },
        addDays(date:Date,days:number){
            let ndate = new Date(date.valueOf());
            ndate.setUTCHours(23);
            ndate.setDate(ndate.getDate() + days);
            return ndate;
        },
        toISOStringDate(date: Date){
            return date.toISOString().slice(0,10);
        }
    },
    components: { VerseCard }
}
</script>
<style scoped>
.read-the-docs {
  color: #888;
}
.verse {
    width: 40%;
}
.parameter {
    width: 30%;
}
</style>

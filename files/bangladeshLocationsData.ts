export interface RawPostOffice {
  id: string
  name: string
  nameBn: string
  postCode: string
  allowed?: boolean
}

export interface RawUpazila {
  id: string
  name: string
  nameBn: string
  allowed?: boolean
  postOffices?: RawPostOffice[]
}

export interface RawDistrict {
  id: string
  name: string
  nameBn: string
  allowed?: boolean
  upazilas: RawUpazila[]
}

export interface RawDivision {
  id: string
  name: string
  nameBn: string
  allowed?: boolean
  districts: RawDistrict[]
}

export const BANGLADESH_LOCATIONS_DATA: RawDivision[] = [
  {
    "id": "dhaka",
    "name": "Dhaka",
    "nameBn": "ঢাকা",
    "allowed": true,
    "districts": [
      {
        "id": "dhaka_d",
        "name": "Dhaka",
        "nameBn": "ঢাকা",
        "allowed": true,
        "upazilas": [
          {
            "id": "dhanmondi",
            "name": "Dhanmondi",
            "nameBn": "ধানমন্ডি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dhanmondi_jigatala_tso_1209",
                "name": "Jigatala TSO",
                "nameBn": "জিগাতলা টিএসও",
                "postCode": "1209",
                "allowed": true
              }
            ]
          },
          {
            "id": "gulshan",
            "name": "Gulshan",
            "nameBn": "গুলশান",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_gulshan_banani_tso_1213",
                "name": "Banani TSO",
                "nameBn": "বনানী টিএসও",
                "postCode": "1213",
                "allowed": true
              },
              {
                "id": "po_gulshan_gulshan_model_town_1212",
                "name": "Gulshan Model Town",
                "nameBn": "গুলশান মডেল টাউন",
                "postCode": "1212",
                "allowed": true
              }
            ]
          },
          {
            "id": "uttara",
            "name": "Uttara",
            "nameBn": "উত্তরা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_uttara_uttara_model_twontso_1230",
                "name": "Uttara Model TwonTSO",
                "nameBn": "উত্তরা মডেল টাউন টিএসও",
                "postCode": "1230",
                "allowed": true
              }
            ]
          },
          {
            "id": "mirpur",
            "name": "Mirpur",
            "nameBn": "মিরপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_mirpur_mirpur_tso_1216",
                "name": "Mirpur TSO",
                "nameBn": "মিরপুর টিএসও",
                "postCode": "1216",
                "allowed": true
              }
            ]
          },
          {
            "id": "mohammadpur",
            "name": "Mohammadpur",
            "nameBn": "মোহাম্মদপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_mohammadpur_mohammadpur_housing_1207",
                "name": "Mohammadpur Housing",
                "nameBn": "মোহাম্মদপুর হাউজিং",
                "postCode": "1207",
                "allowed": true
              },
              {
                "id": "po_mohammadpur_sangsad_bhabantso_1225",
                "name": "Sangsad BhabanTSO",
                "nameBn": "সংসদ ভবন টিএসও",
                "postCode": "1225",
                "allowed": true
              }
            ]
          },
          {
            "id": "motijheel",
            "name": "Motijheel",
            "nameBn": "মতিঝিল",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_motijheel_bangabhabantso_1222",
                "name": "BangabhabanTSO",
                "nameBn": "বঙ্গভবন টিএসও",
                "postCode": "1222",
                "allowed": true
              },
              {
                "id": "po_motijheel_dilkushatso_1223",
                "name": "DilkushaTSO",
                "nameBn": "দিলকুশা টিএসও",
                "postCode": "1223",
                "allowed": true
              }
            ]
          },
          {
            "id": "tejgaon",
            "name": "Tejgaon",
            "nameBn": "তেজগাঁও",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_tejgaon_tejgaon_tso_1215",
                "name": "Tejgaon TSO",
                "nameBn": "তেজগাঁও টিএসও",
                "postCode": "1215",
                "allowed": true
              },
              {
                "id": "po_tejgaon_dhaka_politechnic_1208",
                "name": "Dhaka Politechnic",
                "nameBn": "ঢাকা পলিটেকনিক",
                "postCode": "1208",
                "allowed": true
              }
            ]
          },
          {
            "id": "demra",
            "name": "Demra",
            "nameBn": "ডেমরা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_demra_demra_1360",
                "name": "Demra",
                "nameBn": "ডেমরা",
                "postCode": "1360",
                "allowed": true
              },
              {
                "id": "po_demra_matuail_1362",
                "name": "Matuail",
                "nameBn": "মাতুয়াইল",
                "postCode": "1362",
                "allowed": true
              },
              {
                "id": "po_demra_sarulia_1361",
                "name": "Sarulia",
                "nameBn": "সারুলিয়া",
                "postCode": "1361",
                "allowed": true
              }
            ]
          },
          {
            "id": "savar",
            "name": "Savar",
            "nameBn": "সাভার",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_savar_amin_bazar_1348",
                "name": "Amin Bazar",
                "nameBn": "আমিন বাজার",
                "postCode": "1348",
                "allowed": true
              },
              {
                "id": "po_savar_dairy_farm_1341",
                "name": "Dairy Farm",
                "nameBn": "ডেয়ারি ফার্ম",
                "postCode": "1341",
                "allowed": true
              },
              {
                "id": "po_savar_epz_1349",
                "name": "EPZ",
                "nameBn": "ইপিজেড",
                "postCode": "1349",
                "allowed": true
              },
              {
                "id": "po_savar_jahangirnagar_univer_1342",
                "name": "Jahangirnagar Univer",
                "nameBn": "জাহাঙ্গীরনগর বিশ্ববিদ্যালয়",
                "postCode": "1342",
                "allowed": true
              },
              {
                "id": "po_savar_kashem_cotton_mills_1346",
                "name": "Kashem Cotton Mills",
                "nameBn": "কাশেম কটন মিলস",
                "postCode": "1346",
                "allowed": true
              },
              {
                "id": "po_savar_rajphulbaria_1347",
                "name": "Rajphulbaria",
                "nameBn": "রাজফুলবাড়িয়া",
                "postCode": "1347",
                "allowed": true
              },
              {
                "id": "po_savar_savar_1340",
                "name": "Savar",
                "nameBn": "সাভার",
                "postCode": "1340",
                "allowed": true
              },
              {
                "id": "po_savar_savar_canttonment_1344",
                "name": "Savar Canttonment",
                "nameBn": "সাভার ক্যান্টনমেন্ট",
                "postCode": "1344",
                "allowed": true
              },
              {
                "id": "po_savar_saver_p_a_t_c_1343",
                "name": "Saver P.A.T.C",
                "nameBn": "সাভার পিএটিসি",
                "postCode": "1343",
                "allowed": true
              },
              {
                "id": "po_savar_shimulia_1345",
                "name": "Shimulia",
                "nameBn": "শিমুলিয়া",
                "postCode": "1345",
                "allowed": true
              }
            ]
          },
          {
            "id": "keraniganj",
            "name": "Keraniganj",
            "nameBn": "কেরানীগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_keraniganj_ati_1312",
                "name": "Ati",
                "nameBn": "আটি",
                "postCode": "1312",
                "allowed": true
              },
              {
                "id": "po_keraniganj_dhaka_jute_mills_1311",
                "name": "Dhaka Jute Mills",
                "nameBn": "ঢাকা জুট মিলস",
                "postCode": "1311",
                "allowed": true
              },
              {
                "id": "po_keraniganj_kalatia_1313",
                "name": "Kalatia",
                "nameBn": "কলাতিয়া",
                "postCode": "1313",
                "allowed": true
              },
              {
                "id": "po_keraniganj_keraniganj_1310",
                "name": "Keraniganj",
                "nameBn": "কেরানীগঞ্জ",
                "postCode": "1310",
                "allowed": true
              }
            ]
          },
          {
            "id": "bashundhara",
            "name": "Bashundhara R/A",
            "nameBn": "বসুন্ধরা আ/এ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bashundhara_sadar_1000",
                "name": "Bashundhara R/A Sadar",
                "nameBn": "বসুন্ধরা আ/এ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "banani",
            "name": "Banani",
            "nameBn": "বনানী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_banani_sadar_1000",
                "name": "Banani Sadar",
                "nameBn": "বনানী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "badda",
            "name": "Badda",
            "nameBn": "বাড্ডা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_badda_sadar_1000",
                "name": "Badda Sadar",
                "nameBn": "বাড্ডা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "cantonment",
            "name": "Cantonment",
            "nameBn": "ক্যান্টনমেন্ট",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_cantonment_sadar_1000",
                "name": "Cantonment Sadar",
                "nameBn": "ক্যান্টনমেন্ট সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "chawkbazar",
            "name": "Chawkbazar",
            "nameBn": "চকবাজার",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_chawkbazar_sadar_1000",
                "name": "Chawkbazar Sadar",
                "nameBn": "চকবাজার সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "dakshinkhan",
            "name": "Dakshinkhan",
            "nameBn": "দক্ষিণখান",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dakshinkhan_sadar_1000",
                "name": "Dakshinkhan Sadar",
                "nameBn": "দক্ষিণখান সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "darus_salam",
            "name": "Darus Salam",
            "nameBn": "দারুস সালাম",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_darus_salam_sadar_1000",
                "name": "Darus Salam Sadar",
                "nameBn": "দারুস সালাম সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "dhamrai",
            "name": "Dhamrai",
            "nameBn": "ধামরাই",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dhamrai_dhamrai_1350",
                "name": "Dhamrai",
                "nameBn": "ধামরাই",
                "postCode": "1350",
                "allowed": true
              },
              {
                "id": "po_dhamrai_kamalpur_1351",
                "name": "Kamalpur",
                "nameBn": "কামালপুর",
                "postCode": "1351",
                "allowed": true
              }
            ]
          },
          {
            "id": "dohar",
            "name": "Dohar",
            "nameBn": "দোহার",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dohar_sadar_1000",
                "name": "Dohar Sadar",
                "nameBn": "দোহার সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "hazaribagh",
            "name": "Hazaribagh",
            "nameBn": "হাজারীবাগ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_hazaribagh_sadar_1000",
                "name": "Hazaribagh Sadar",
                "nameBn": "হাজারীবাগ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "jatrabari",
            "name": "Jatrabari",
            "nameBn": "যাত্রাবাড়ী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_jatrabari_dhania_tso_1232",
                "name": "Dhania TSO",
                "nameBn": "ধানিয়া টিএসও",
                "postCode": "1232",
                "allowed": true
              }
            ]
          },
          {
            "id": "kadamtali",
            "name": "Kadamtali",
            "nameBn": "কদমতলী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kadamtali_sadar_1000",
                "name": "Kadamtali Sadar",
                "nameBn": "কদমতলী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kafrul",
            "name": "Kafrul",
            "nameBn": "কাফরুল",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kafrul_sadar_1000",
                "name": "Kafrul Sadar",
                "nameBn": "কাফরুল সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kalabagan",
            "name": "Kalabagan",
            "nameBn": "কলাবাগান",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kalabagan_sadar_1000",
                "name": "Kalabagan Sadar",
                "nameBn": "কলাবাগান সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kamrangirchar",
            "name": "Kamrangirchar",
            "nameBn": "কামরাঙ্গীরচর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kamrangirchar_sadar_1000",
                "name": "Kamrangirchar Sadar",
                "nameBn": "কামরাঙ্গীরচর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "khilgaon",
            "name": "Khilgaon",
            "nameBn": "খিলগাঁও",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_khilgaon_khilgaontso_1219",
                "name": "KhilgaonTSO",
                "nameBn": "খিলগাঁও টিএসও",
                "postCode": "1219",
                "allowed": true
              }
            ]
          },
          {
            "id": "khilkhet",
            "name": "Khilkhet",
            "nameBn": "খিলক্ষেত",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_khilkhet_khilkhettso_1229",
                "name": "KhilkhetTSO",
                "nameBn": "খিলক্ষেত টিএসও",
                "postCode": "1229",
                "allowed": true
              }
            ]
          },
          {
            "id": "lalbagh",
            "name": "Lalbagh",
            "nameBn": "লালবাগ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_lalbagh_posta_tso_1211",
                "name": "Posta TSO",
                "nameBn": "পোস্তা টিএসও",
                "postCode": "1211",
                "allowed": true
              }
            ]
          },
          {
            "id": "nawabganj_d",
            "name": "Nawabganj",
            "nameBn": "নবাবগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_nawabganj_d_agla_1323",
                "name": "Agla",
                "nameBn": "আগলা",
                "postCode": "1323",
                "allowed": true
              },
              {
                "id": "po_nawabganj_d_churain_1325",
                "name": "Churain",
                "nameBn": "চূড়াইন",
                "postCode": "1325",
                "allowed": true
              },
              {
                "id": "po_nawabganj_d_daudpur_1322",
                "name": "Daudpur",
                "nameBn": "দাউদপুর",
                "postCode": "1322",
                "allowed": true
              },
              {
                "id": "po_nawabganj_d_hasnabad_1321",
                "name": "Hasnabad",
                "nameBn": "হাসনাবাদ",
                "postCode": "1321",
                "allowed": true
              },
              {
                "id": "po_nawabganj_d_khalpar_1324",
                "name": "Khalpar",
                "nameBn": "খালপার",
                "postCode": "1324",
                "allowed": true
              },
              {
                "id": "po_nawabganj_d_nawabganj_1320",
                "name": "Nawabganj",
                "nameBn": "নবাবগঞ্জ",
                "postCode": "1320",
                "allowed": true
              }
            ]
          },
          {
            "id": "new_market",
            "name": "New Market",
            "nameBn": "নিউ মার্কেট",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_new_market_new_market_tso_1205",
                "name": "New Market TSO",
                "nameBn": "নিউ মার্কেট টিএসও",
                "postCode": "1205",
                "allowed": true
              }
            ]
          },
          {
            "id": "pallabi",
            "name": "Pallabi",
            "nameBn": "পল্লবী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_pallabi_sadar_1000",
                "name": "Pallabi Sadar",
                "nameBn": "পল্লবী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "paltan",
            "name": "Paltan",
            "nameBn": "পল্টন",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_paltan_dhaka_gpo_1000",
                "name": "Dhaka GPO",
                "nameBn": "ঢাকা জিপিও",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "ramna",
            "name": "Ramna",
            "nameBn": "রমনা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_ramna_shantinagr_tso_1217",
                "name": "Shantinagr TSO",
                "nameBn": "শান্তিনগর টিএসও",
                "postCode": "1217",
                "allowed": true
              }
            ]
          },
          {
            "id": "rampura",
            "name": "Rampura",
            "nameBn": "রামপুরা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_rampura_sadar_1000",
                "name": "Rampura Sadar",
                "nameBn": "রামপুরা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sabujbagh",
            "name": "Sabujbagh",
            "nameBn": "সবুজবাগ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sabujbagh_basabo_tso_1214",
                "name": "Basabo TSO",
                "nameBn": "বাসাবো টিএসও",
                "postCode": "1214",
                "allowed": true
              }
            ]
          },
          {
            "id": "shah_ali",
            "name": "Shah Ali",
            "nameBn": "শাহ আলী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_shah_ali_sadar_1000",
                "name": "Shah Ali Sadar",
                "nameBn": "শাহ আলী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "shahbagh",
            "name": "Shahbagh",
            "nameBn": "শাহবাগ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_shahbagh_sadar_1000",
                "name": "Shahbagh Sadar",
                "nameBn": "শাহবাগ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sher_e_bangla_nagar",
            "name": "Sher-e-Bangla Nagar",
            "nameBn": "শেরেবাংলা নগর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sher_e_bangla_nagar_sadar_1000",
                "name": "Sher-e-Bangla Nagar Sadar",
                "nameBn": "শেরেবাংলা নগর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "shyampur",
            "name": "Shyampur",
            "nameBn": "শ্যামপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_shyampur_sadar_1000",
                "name": "Shyampur Sadar",
                "nameBn": "শ্যামপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sutrapur",
            "name": "Sutrapur",
            "nameBn": "সূত্রাপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sutrapur_dhaka_sadar_ho_1100",
                "name": "Dhaka Sadar HO",
                "nameBn": "ঢাকা সদর প্রধান ডাকঘর",
                "postCode": "1100",
                "allowed": true
              },
              {
                "id": "po_sutrapur_gendaria_tso_1204",
                "name": "Gendaria TSO",
                "nameBn": "গেন্ডারিয়া টিএসও",
                "postCode": "1204",
                "allowed": true
              },
              {
                "id": "po_sutrapur_wari_tso_1203",
                "name": "Wari TSO",
                "nameBn": "ওয়ারী টিএসও",
                "postCode": "1203",
                "allowed": true
              }
            ]
          },
          {
            "id": "turag",
            "name": "Turag",
            "nameBn": "তুরাগ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_turag_sadar_1000",
                "name": "Turag Sadar",
                "nameBn": "তুরাগ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "uttar_khan",
            "name": "Uttar Khan",
            "nameBn": "উত্তরখান",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_uttar_khan_sadar_1000",
                "name": "Uttar Khan Sadar",
                "nameBn": "উত্তরখান সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "wari",
            "name": "Wari",
            "nameBn": "ওয়ারী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_wari_sadar_1000",
                "name": "Wari Sadar",
                "nameBn": "ওয়ারী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "gazipur",
        "name": "Gazipur",
        "nameBn": "গাজীপুর",
        "allowed": true,
        "upazilas": [
          {
            "id": "gazipur_sadar",
            "name": "Gazipur Sadar",
            "nameBn": "গাজীপুর সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_gazipur_sadar_b_o_f_1703",
                "name": "B.O.F",
                "nameBn": "বিওএফ",
                "postCode": "1703",
                "allowed": true
              },
              {
                "id": "po_gazipur_sadar_b_r_r_1701",
                "name": "B.R.R",
                "nameBn": "বিআরআর",
                "postCode": "1701",
                "allowed": true
              },
              {
                "id": "po_gazipur_sadar_chandna_1702",
                "name": "Chandna",
                "nameBn": "চান্দনা",
                "postCode": "1702",
                "allowed": true
              },
              {
                "id": "po_gazipur_sadar_gazipur_sadar_1700",
                "name": "Gazipur Sadar",
                "nameBn": "গাজীপুর সদর",
                "postCode": "1700",
                "allowed": true
              },
              {
                "id": "po_gazipur_sadar_national_university_1704",
                "name": "National University",
                "nameBn": "জাতীয় বিশ্ববিদ্যালয়",
                "postCode": "1704",
                "allowed": true
              }
            ]
          },
          {
            "id": "kaliakair",
            "name": "Kaliakair",
            "nameBn": "কালিয়াকৈর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kaliakair_kaliakaar_1750",
                "name": "Kaliakaar",
                "nameBn": "কালিয়াকৈর",
                "postCode": "1750",
                "allowed": true
              },
              {
                "id": "po_kaliakair_safipur_1751",
                "name": "Safipur",
                "nameBn": "সফিপুর",
                "postCode": "1751",
                "allowed": true
              }
            ]
          },
          {
            "id": "kaliganj_g",
            "name": "Kaliganj",
            "nameBn": "কালীগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kaliganj_g_kaliganj_1720",
                "name": "Kaliganj",
                "nameBn": "কালীগঞ্জ",
                "postCode": "1720",
                "allowed": true
              },
              {
                "id": "po_kaliganj_g_pubail_1721",
                "name": "Pubail",
                "nameBn": "পুবাইল",
                "postCode": "1721",
                "allowed": true
              },
              {
                "id": "po_kaliganj_g_santanpara_1722",
                "name": "Santanpara",
                "nameBn": "সন্তনপাড়া",
                "postCode": "1722",
                "allowed": true
              },
              {
                "id": "po_kaliganj_g_vaoal_jamalpur_1723",
                "name": "Vaoal Jamalpur",
                "nameBn": "ভাওয়াল জামালপুর",
                "postCode": "1723",
                "allowed": true
              }
            ]
          },
          {
            "id": "kapasia",
            "name": "Kapasia",
            "nameBn": "কপাসিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kapasia_kapashia_1730",
                "name": "kapashia",
                "nameBn": "কাপাসিয়া",
                "postCode": "1730",
                "allowed": true
              }
            ]
          },
          {
            "id": "sreepur_g",
            "name": "Sreepur",
            "nameBn": "শ্রীপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sreepur_g_barmi_1743",
                "name": "Barmi",
                "nameBn": "বর্মি",
                "postCode": "1743",
                "allowed": true
              },
              {
                "id": "po_sreepur_g_bashamur_1747",
                "name": "Bashamur",
                "nameBn": "বশামুর",
                "postCode": "1747",
                "allowed": true
              },
              {
                "id": "po_sreepur_g_boubi_1748",
                "name": "Boubi",
                "nameBn": "বাউবি",
                "postCode": "1748",
                "allowed": true
              },
              {
                "id": "po_sreepur_g_kawraid_1745",
                "name": "Kawraid",
                "nameBn": "কাওরাইদ",
                "postCode": "1745",
                "allowed": true
              },
              {
                "id": "po_sreepur_g_satkhamair_1744",
                "name": "Satkhamair",
                "nameBn": "সাতখামাইর",
                "postCode": "1744",
                "allowed": true
              },
              {
                "id": "po_sreepur_g_sreepur_1740",
                "name": "Sreepur",
                "nameBn": "শ্রীপুর",
                "postCode": "1740",
                "allowed": true
              }
            ]
          },
          {
            "id": "tongi",
            "name": "Tongi",
            "nameBn": "টঙ্গী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_tongi_ershad_nagar_1712",
                "name": "Ershad Nagar",
                "nameBn": "ইরশাদ নগর",
                "postCode": "1712",
                "allowed": true
              },
              {
                "id": "po_tongi_monnunagar_1710",
                "name": "Monnunagar",
                "nameBn": "মন্নুনগর",
                "postCode": "1710",
                "allowed": true
              },
              {
                "id": "po_tongi_nishat_nagar_1711",
                "name": "Nishat Nagar",
                "nameBn": "নিশাত নগর",
                "postCode": "1711",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "narayanganj",
        "name": "Narayanganj",
        "nameBn": "নারায়ণগঞ্জ",
        "allowed": true,
        "upazilas": [
          {
            "id": "nj_sadar",
            "name": "Narayanganj Sadar",
            "nameBn": "নারায়ণগঞ্জ সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_nj_sadar_barfa_8102",
                "name": "Barfa",
                "nameBn": "বারফা",
                "postCode": "8102",
                "allowed": true
              },
              {
                "id": "po_nj_sadar_chandradighalia_8013",
                "name": "Chandradighalia",
                "nameBn": "চন্দ্রদিঘলিয়া",
                "postCode": "8013",
                "allowed": true
              },
              {
                "id": "po_nj_sadar_gopalganj_sadar_8100",
                "name": "Gopalganj Sadar",
                "nameBn": "গোপালগঞ্জ সদর",
                "postCode": "8100",
                "allowed": true
              },
              {
                "id": "po_nj_sadar_ulpur_8101",
                "name": "Ulpur",
                "nameBn": "উলপুর",
                "postCode": "8101",
                "allowed": true
              },
              {
                "id": "po_nj_sadar_kishoreganj_s_mills_2301",
                "name": "Kishoreganj S.Mills",
                "nameBn": "কিশোরগঞ্জ টেক্সটাইল মিলস",
                "postCode": "2301",
                "allowed": true
              },
              {
                "id": "po_nj_sadar_kishoreganj_sadar_2300",
                "name": "Kishoreganj Sadar",
                "nameBn": "কিশোরগঞ্জ সদর",
                "postCode": "2300",
                "allowed": true
              },
              {
                "id": "po_nj_sadar_maizhati_2302",
                "name": "Maizhati",
                "nameBn": "মাইজহাটি",
                "postCode": "2302",
                "allowed": true
              },
              {
                "id": "po_nj_sadar_nilganj_2303",
                "name": "Nilganj",
                "nameBn": "নীলগঞ্জ",
                "postCode": "2303",
                "allowed": true
              },
              {
                "id": "po_nj_sadar_barangail_1804",
                "name": "Barangail",
                "nameBn": "বরঙ্গাইল",
                "postCode": "1804",
                "allowed": true
              },
              {
                "id": "po_nj_sadar_gorpara_1802",
                "name": "Gorpara",
                "nameBn": "গড়পাড়া",
                "postCode": "1802",
                "allowed": true
              },
              {
                "id": "po_nj_sadar_mahadebpur_1803",
                "name": "Mahadebpur",
                "nameBn": "মহাদেবপুর",
                "postCode": "1803",
                "allowed": true
              },
              {
                "id": "po_nj_sadar_manikganj_bazar_1801",
                "name": "Manikganj Bazar",
                "nameBn": "মানিকগঞ্জ বাজার",
                "postCode": "1801",
                "allowed": true
              },
              {
                "id": "po_nj_sadar_manikganj_sadar_1800",
                "name": "Manikganj Sadar",
                "nameBn": "মানিকগঞ্জ সদর",
                "postCode": "1800",
                "allowed": true
              },
              {
                "id": "po_nj_sadar_kathakhali_1503",
                "name": "Kathakhali",
                "nameBn": "কাটখালী",
                "postCode": "1503",
                "allowed": true
              },
              {
                "id": "po_nj_sadar_mirkadim_1502",
                "name": "Mirkadim",
                "nameBn": "মিরকাদিম",
                "postCode": "1502",
                "allowed": true
              },
              {
                "id": "po_nj_sadar_munshiganj_sadar_1500",
                "name": "Munshiganj Sadar",
                "nameBn": "মুন্সীগঞ্জ সদর",
                "postCode": "1500",
                "allowed": true
              },
              {
                "id": "po_nj_sadar_rikabibazar_1501",
                "name": "Rikabibazar",
                "nameBn": "রিকাবীবাজার",
                "postCode": "1501",
                "allowed": true
              }
            ]
          },
          {
            "id": "araihabzar",
            "name": "Araihazar",
            "nameBn": "আড়াইহাজার",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_araihabzar_sadar_1000",
                "name": "Araihazar Sadar",
                "nameBn": "আড়াইহাজার সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bandar_nj",
            "name": "Bandar",
            "nameBn": "বন্দর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bandar_nj_sadar_1000",
                "name": "Bandar Sadar",
                "nameBn": "বন্দর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "rupganj",
            "name": "Rupganj",
            "nameBn": "রূপগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_rupganj_sadar_1000",
                "name": "Rupganj Sadar",
                "nameBn": "রূপগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sonargaon",
            "name": "Sonargaon",
            "nameBn": "সোনারগাঁও",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sonargaon_sadar_1000",
                "name": "Sonargaon Sadar",
                "nameBn": "সোনারগাঁও সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "narsingdi",
        "name": "Narsingdi",
        "nameBn": "নরসিংদী",
        "allowed": true,
        "upazilas": [
          {
            "id": "narsingdi_sadar",
            "name": "Narsingdi Sadar",
            "nameBn": "নরসিংদী সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_narsingdi_sadar_sadar_1000",
                "name": "Narsingdi Sadar Sadar",
                "nameBn": "নরসিংদী সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "belabo",
            "name": "Belabo",
            "nameBn": "বেলাবো",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_belabo_sadar_1000",
                "name": "Belabo Sadar",
                "nameBn": "বেলাবো সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "monohardi",
            "name": "Monohardi",
            "nameBn": "মনোহরদী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_monohardi_sadar_1000",
                "name": "Monohardi Sadar",
                "nameBn": "মনোহরদী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "palash",
            "name": "Palash",
            "nameBn": "পলাশ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_palash_sadar_1000",
                "name": "Palash Sadar",
                "nameBn": "পলাশ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "raipura",
            "name": "Raipura",
            "nameBn": "রায়পুরা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_raipura_sadar_1000",
                "name": "Raipura Sadar",
                "nameBn": "রায়পুরা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "shibpur_n",
            "name": "Shibpur",
            "nameBn": "শিবপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_shibpur_n_sadar_1000",
                "name": "Shibpur Sadar",
                "nameBn": "শিবপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "munshiganj",
        "name": "Munshiganj",
        "nameBn": "মুন্সীগঞ্জ",
        "allowed": true,
        "upazilas": [
          {
            "id": "munshiganj_sadar",
            "name": "Munshiganj Sadar",
            "nameBn": "মুন্সীগঞ্জ সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_munshiganj_sadar_kathakhali_1503",
                "name": "Kathakhali",
                "nameBn": "কাটখালী",
                "postCode": "1503",
                "allowed": true
              },
              {
                "id": "po_munshiganj_sadar_mirkadim_1502",
                "name": "Mirkadim",
                "nameBn": "মিরকাদিম",
                "postCode": "1502",
                "allowed": true
              },
              {
                "id": "po_munshiganj_sadar_munshiganj_sadar_1500",
                "name": "Munshiganj Sadar",
                "nameBn": "মুন্সীগঞ্জ সদর",
                "postCode": "1500",
                "allowed": true
              },
              {
                "id": "po_munshiganj_sadar_rikabibazar_1501",
                "name": "Rikabibazar",
                "nameBn": "রিকাবীবাজার",
                "postCode": "1501",
                "allowed": true
              }
            ]
          },
          {
            "id": "gazaria",
            "name": "Gazaria",
            "nameBn": "গজারিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_gazaria_sadar_1000",
                "name": "Gazaria Sadar",
                "nameBn": "গজারিয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "louhajang",
            "name": "Louhajang",
            "nameBn": "লৌহজং",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_louhajang_sadar_1000",
                "name": "Louhajang Sadar",
                "nameBn": "লৌহজং সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sirajdikhan",
            "name": "Sirajdikhan",
            "nameBn": "সিরাজদিখান",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sirajdikhan_ichapur_1542",
                "name": "Ichapur",
                "nameBn": "ইছাপুর",
                "postCode": "1542",
                "allowed": true
              },
              {
                "id": "po_sirajdikhan_kola_1541",
                "name": "Kola",
                "nameBn": "কোলা",
                "postCode": "1541",
                "allowed": true
              },
              {
                "id": "po_sirajdikhan_malkha_nagar_1543",
                "name": "Malkha Nagar",
                "nameBn": "মালখানগর",
                "postCode": "1543",
                "allowed": true
              },
              {
                "id": "po_sirajdikhan_shekher_nagar_1544",
                "name": "Shekher Nagar",
                "nameBn": "শেখেরনগর",
                "postCode": "1544",
                "allowed": true
              },
              {
                "id": "po_sirajdikhan_sirajdikhan_1540",
                "name": "Sirajdikhan",
                "nameBn": "সিরাজদিখান",
                "postCode": "1540",
                "allowed": true
              }
            ]
          },
          {
            "id": "sreenagar",
            "name": "Sreenagar",
            "nameBn": "শ্রীনগর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sreenagar_sadar_1000",
                "name": "Sreenagar Sadar",
                "nameBn": "শ্রীনগর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "tongibari",
            "name": "Tongibari",
            "nameBn": "টঙ্গিবাড়ী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_tongibari_sadar_1000",
                "name": "Tongibari Sadar",
                "nameBn": "টঙ্গিবাড়ী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "manikganj",
        "name": "Manikganj",
        "nameBn": "মানিকগঞ্জ",
        "allowed": true,
        "upazilas": [
          {
            "id": "manikganj_sadar",
            "name": "Manikganj Sadar",
            "nameBn": "মানিকগঞ্জ সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_manikganj_sadar_barangail_1804",
                "name": "Barangail",
                "nameBn": "বরঙ্গাইল",
                "postCode": "1804",
                "allowed": true
              },
              {
                "id": "po_manikganj_sadar_gorpara_1802",
                "name": "Gorpara",
                "nameBn": "গড়পাড়া",
                "postCode": "1802",
                "allowed": true
              },
              {
                "id": "po_manikganj_sadar_mahadebpur_1803",
                "name": "Mahadebpur",
                "nameBn": "মহাদেবপুর",
                "postCode": "1803",
                "allowed": true
              },
              {
                "id": "po_manikganj_sadar_manikganj_bazar_1801",
                "name": "Manikganj Bazar",
                "nameBn": "মানিকগঞ্জ বাজার",
                "postCode": "1801",
                "allowed": true
              },
              {
                "id": "po_manikganj_sadar_manikganj_sadar_1800",
                "name": "Manikganj Sadar",
                "nameBn": "মানিকগঞ্জ সদর",
                "postCode": "1800",
                "allowed": true
              }
            ]
          },
          {
            "id": "singair",
            "name": "Singair",
            "nameBn": "সিংগাইর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_singair_baira_1821",
                "name": "Baira",
                "nameBn": "বায়রা",
                "postCode": "1821",
                "allowed": true
              },
              {
                "id": "po_singair_joymantop_1822",
                "name": "joymantop",
                "nameBn": "জয়মন্তপ",
                "postCode": "1822",
                "allowed": true
              },
              {
                "id": "po_singair_singair_1820",
                "name": "Singair",
                "nameBn": "সিংগাইর",
                "postCode": "1820",
                "allowed": true
              }
            ]
          },
          {
            "id": "shibalaya",
            "name": "Shibalaya",
            "nameBn": "শিবালয়",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_shibalaya_aricha_1851",
                "name": "Aricha",
                "nameBn": "আরিচা",
                "postCode": "1851",
                "allowed": true
              },
              {
                "id": "po_shibalaya_shibaloy_1850",
                "name": "Shibaloy",
                "nameBn": "শিবালয়",
                "postCode": "1850",
                "allowed": true
              },
              {
                "id": "po_shibalaya_tewta_1852",
                "name": "Tewta",
                "nameBn": "তেওতা",
                "postCode": "1852",
                "allowed": true
              },
              {
                "id": "po_shibalaya_uthli_1853",
                "name": "Uthli",
                "nameBn": "উথলী",
                "postCode": "1853",
                "allowed": true
              }
            ]
          },
          {
            "id": "saturia",
            "name": "Saturia",
            "nameBn": "সাটুরিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_saturia_baliati_1811",
                "name": "Baliati",
                "nameBn": "বালিয়াটি",
                "postCode": "1811",
                "allowed": true
              },
              {
                "id": "po_saturia_saturia_1810",
                "name": "Saturia",
                "nameBn": "সাটুরিয়া",
                "postCode": "1810",
                "allowed": true
              }
            ]
          },
          {
            "id": "harirampur",
            "name": "Harirampur",
            "nameBn": "হরিরামপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_harirampur_jhitka_1831",
                "name": "Jhitka",
                "nameBn": "ঝিটকা",
                "postCode": "1831",
                "allowed": true
              },
              {
                "id": "po_harirampur_lechhraganj_1830",
                "name": "Lechhraganj",
                "nameBn": "লেচ্ছড়াগঞ্জ",
                "postCode": "1830",
                "allowed": true
              }
            ]
          },
          {
            "id": "ghior",
            "name": "Ghior",
            "nameBn": "ঘিওরে",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_ghior_sadar_1000",
                "name": "Ghior Sadar",
                "nameBn": "ঘিওরে সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "daulatpur_m",
            "name": "Daulatpur",
            "nameBn": "দৌলতপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_daulatpur_m_doulatpur_1860",
                "name": "Doulatpur",
                "nameBn": "দৌলতপুর",
                "postCode": "1860",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "kishoreganj",
        "name": "Kishoreganj",
        "nameBn": "কিশোরগঞ্জ",
        "allowed": true,
        "upazilas": [
          {
            "id": "kishoreganj_sadar",
            "name": "Kishoreganj Sadar",
            "nameBn": "কিশোরগঞ্জ সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kishoreganj_sadar_kishoreganj_s_mills_2301",
                "name": "Kishoreganj S.Mills",
                "nameBn": "কিশোরগঞ্জ টেক্সটাইল মিলস",
                "postCode": "2301",
                "allowed": true
              },
              {
                "id": "po_kishoreganj_sadar_kishoreganj_sadar_2300",
                "name": "Kishoreganj Sadar",
                "nameBn": "কিশোরগঞ্জ সদর",
                "postCode": "2300",
                "allowed": true
              },
              {
                "id": "po_kishoreganj_sadar_maizhati_2302",
                "name": "Maizhati",
                "nameBn": "মাইজহাটি",
                "postCode": "2302",
                "allowed": true
              },
              {
                "id": "po_kishoreganj_sadar_nilganj_2303",
                "name": "Nilganj",
                "nameBn": "নীলগঞ্জ",
                "postCode": "2303",
                "allowed": true
              }
            ]
          },
          {
            "id": "astagram",
            "name": "Astagram",
            "nameBn": "অষ্টগ্রাম",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_astagram_sadar_1000",
                "name": "Astagram Sadar",
                "nameBn": "অষ্টগ্রাম সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bajitpur",
            "name": "Bajitpur",
            "nameBn": "বাজিতপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bajitpur_bajitpur_2336",
                "name": "Bajitpur",
                "nameBn": "বাজিতপুর",
                "postCode": "2336",
                "allowed": true
              },
              {
                "id": "po_bajitpur_laksmipur_2338",
                "name": "Laksmipur",
                "nameBn": "লক্ষ্মীপুর",
                "postCode": "2338",
                "allowed": true
              },
              {
                "id": "po_bajitpur_sararchar_2337",
                "name": "Sararchar",
                "nameBn": "চরসারংপুর",
                "postCode": "2337",
                "allowed": true
              }
            ]
          },
          {
            "id": "bhairab",
            "name": "Bhairab",
            "nameBn": "ভৈরব",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bhairab_bhairab_2350",
                "name": "Bhairab",
                "nameBn": "ভৈরব",
                "postCode": "2350",
                "allowed": true
              }
            ]
          },
          {
            "id": "hossainpur",
            "name": "Hossainpur",
            "nameBn": "হোসেনপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_hossainpur_sadar_1000",
                "name": "Hossainpur Sadar",
                "nameBn": "হোসেনপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "itna",
            "name": "Itna",
            "nameBn": "ইটনা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_itna_itna_2390",
                "name": "Itna",
                "nameBn": "ইটনা",
                "postCode": "2390",
                "allowed": true
              }
            ]
          },
          {
            "id": "karimganj",
            "name": "Karimganj",
            "nameBn": "করিমগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_karimganj_karimganj_2310",
                "name": "Karimganj",
                "nameBn": "করিমগঞ্জ",
                "postCode": "2310",
                "allowed": true
              }
            ]
          },
          {
            "id": "katiadi",
            "name": "Katiadi",
            "nameBn": "কটিয়াদী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_katiadi_gochhihata_2331",
                "name": "Gochhihata",
                "nameBn": "গচ্ছিহাটা",
                "postCode": "2331",
                "allowed": true
              },
              {
                "id": "po_katiadi_katiadi_2330",
                "name": "Katiadi",
                "nameBn": "কটিয়াদী",
                "postCode": "2330",
                "allowed": true
              }
            ]
          },
          {
            "id": "kuliarchar",
            "name": "Kuliarchar",
            "nameBn": "কুলিয়ারচর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kuliarchar_chhoysuti_2341",
                "name": "Chhoysuti",
                "nameBn": "ছয়সূতী",
                "postCode": "2341",
                "allowed": true
              },
              {
                "id": "po_kuliarchar_kuliarchar_2340",
                "name": "Kuliarchar",
                "nameBn": "কুলিয়ারচর",
                "postCode": "2340",
                "allowed": true
              }
            ]
          },
          {
            "id": "mithamain",
            "name": "Mithamain",
            "nameBn": "মিঠামইন",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_mithamain_sadar_1000",
                "name": "Mithamain Sadar",
                "nameBn": "মিঠামইন সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "nikli",
            "name": "Nikli",
            "nameBn": "নিকলী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_nikli_nikli_2360",
                "name": "Nikli",
                "nameBn": "নিকলী",
                "postCode": "2360",
                "allowed": true
              }
            ]
          },
          {
            "id": "pakundia",
            "name": "Pakundia",
            "nameBn": "পাকুন্দিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_pakundia_pakundia_2326",
                "name": "Pakundia",
                "nameBn": "পাকুন্দিয়া",
                "postCode": "2326",
                "allowed": true
              }
            ]
          },
          {
            "id": "tarail",
            "name": "Tarail",
            "nameBn": "তাড়াইল",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_tarail_sadar_1000",
                "name": "Tarail Sadar",
                "nameBn": "তাড়াইল সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "tangail",
        "name": "Tangail",
        "nameBn": "টাঙ্গাইল",
        "allowed": true,
        "upazilas": [
          {
            "id": "tangail_sadar",
            "name": "Tangail Sadar",
            "nameBn": "টাঙ্গাইল সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_tangail_sadar_sadar_1000",
                "name": "Tangail Sadar Sadar",
                "nameBn": "টাঙ্গাইল সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "basail",
            "name": "Basail",
            "nameBn": "বাসাইল",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_basail_sadar_1000",
                "name": "Basail Sadar",
                "nameBn": "বাসাইল সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bhuapur",
            "name": "Bhuapur",
            "nameBn": "ভূঞাপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bhuapur_sadar_1000",
                "name": "Bhuapur Sadar",
                "nameBn": "ভূঞাপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "delduar",
            "name": "Delduar",
            "nameBn": "দেলদুয়ার",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_delduar_sadar_1000",
                "name": "Delduar Sadar",
                "nameBn": "দেলদুয়ার সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "dhanbari",
            "name": "Dhanbari",
            "nameBn": "ধনবাড়ী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dhanbari_sadar_1000",
                "name": "Dhanbari Sadar",
                "nameBn": "ধনবাড়ী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "ghatail",
            "name": "Ghatail",
            "nameBn": "ঘাটাইল",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_ghatail_sadar_1000",
                "name": "Ghatail Sadar",
                "nameBn": "ঘাটাইল সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "gopalpur_t",
            "name": "Gopalpur",
            "nameBn": "গোপালপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_gopalpur_t_sadar_1000",
                "name": "Gopalpur Sadar",
                "nameBn": "গোপালপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kalihati",
            "name": "Kalihati",
            "nameBn": "কালিহাতী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kalihati_sadar_1000",
                "name": "Kalihati Sadar",
                "nameBn": "কালিহাতী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "madhupur",
            "name": "Madhupur",
            "nameBn": "মধুপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_madhupur_sadar_1000",
                "name": "Madhupur Sadar",
                "nameBn": "মধুপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "mirzapur",
            "name": "Mirzapur",
            "nameBn": "মির্জাপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_mirzapur_sadar_1000",
                "name": "Mirzapur Sadar",
                "nameBn": "মির্জাপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "nagarpur",
            "name": "Nagarpur",
            "nameBn": "নাগরপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_nagarpur_sadar_1000",
                "name": "Nagarpur Sadar",
                "nameBn": "নাগরপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sakhipur",
            "name": "Sakhipur",
            "nameBn": "সখিপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sakhipur_sadar_1000",
                "name": "Sakhipur Sadar",
                "nameBn": "সখিপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "faridpur",
        "name": "Faridpur",
        "nameBn": "ফরিদপুর",
        "allowed": true,
        "upazilas": [
          {
            "id": "faridpur_sadar",
            "name": "Faridpur Sadar",
            "nameBn": "ফরিদপুর সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_faridpur_sadar_ambikapur_7802",
                "name": "Ambikapur",
                "nameBn": "অম্বিকাপুর",
                "postCode": "7802",
                "allowed": true
              },
              {
                "id": "po_faridpur_sadar_baitulaman_politecni_7803",
                "name": "Baitulaman Politecni",
                "nameBn": "বাইতুল আমান পলিটেকনিক",
                "postCode": "7803",
                "allowed": true
              },
              {
                "id": "po_faridpur_sadar_faridpursadar_7800",
                "name": "Faridpursadar",
                "nameBn": "ফরিদপুর সদর",
                "postCode": "7800",
                "allowed": true
              },
              {
                "id": "po_faridpur_sadar_kanaipur_7801",
                "name": "Kanaipur",
                "nameBn": "কানাইপুর",
                "postCode": "7801",
                "allowed": true
              }
            ]
          },
          {
            "id": "alfadanga",
            "name": "Alfadanga",
            "nameBn": "আলফাডাঙ্গা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_alfadanga_alfadanga_7870",
                "name": "Alfadanga",
                "nameBn": "আলফাডাঙা",
                "postCode": "7870",
                "allowed": true
              }
            ]
          },
          {
            "id": "bhanga",
            "name": "Bhanga",
            "nameBn": "ভাঙ্গা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bhanga_bhanga_7830",
                "name": "Bhanga",
                "nameBn": "ভাঙ্গা",
                "postCode": "7830",
                "allowed": true
              }
            ]
          },
          {
            "id": "boalmari",
            "name": "Boalmari",
            "nameBn": "বোয়ালমারী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_boalmari_boalmari_7860",
                "name": "Boalmari",
                "nameBn": "বোয়ালমারী",
                "postCode": "7860",
                "allowed": true
              },
              {
                "id": "po_boalmari_rupatpat_7861",
                "name": "Rupatpat",
                "nameBn": "রুপাতপাত",
                "postCode": "7861",
                "allowed": true
              }
            ]
          },
          {
            "id": "charbhadrasan",
            "name": "Charbhadrasan",
            "nameBn": "চরভদ্রাসন",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_charbhadrasan_charbadrashan_7810",
                "name": "Charbadrashan",
                "nameBn": "চরভদ্রাসন",
                "postCode": "7810",
                "allowed": true
              }
            ]
          },
          {
            "id": "madhukhali",
            "name": "Madhukhali",
            "nameBn": "মধুখালী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_madhukhali_sadar_1000",
                "name": "Madhukhali Sadar",
                "nameBn": "মধুখালী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "nagarkanda",
            "name": "Nagarkanda",
            "nameBn": "নগরকান্দা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_nagarkanda_nagarkanda_7840",
                "name": "Nagarkanda",
                "nameBn": "নগরকান্দা",
                "postCode": "7840",
                "allowed": true
              },
              {
                "id": "po_nagarkanda_talma_7841",
                "name": "Talma",
                "nameBn": "তালমা",
                "postCode": "7841",
                "allowed": true
              }
            ]
          },
          {
            "id": "sadarpur",
            "name": "Sadarpur",
            "nameBn": "সদরপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sadarpur_bishwa_jaker_manjil_7822",
                "name": "Bishwa jaker Manjil",
                "nameBn": "বিশ্ব জাকের মঞ্জিল",
                "postCode": "7822",
                "allowed": true
              },
              {
                "id": "po_sadarpur_hat_krishapur_7821",
                "name": "Hat Krishapur",
                "nameBn": "হাট কৃষ্টপুর",
                "postCode": "7821",
                "allowed": true
              },
              {
                "id": "po_sadarpur_sadarpur_7820",
                "name": "Sadarpur",
                "nameBn": "সদরপুর",
                "postCode": "7820",
                "allowed": true
              }
            ]
          },
          {
            "id": "saltha",
            "name": "Saltha",
            "nameBn": "সালথা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_saltha_sadar_1000",
                "name": "Saltha Sadar",
                "nameBn": "সালথা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "gopalganj",
        "name": "Gopalganj",
        "nameBn": "গোপালগঞ্জ",
        "allowed": true,
        "upazilas": [
          {
            "id": "gopalganj_sadar",
            "name": "Gopalganj Sadar",
            "nameBn": "গোপালগঞ্জ সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_gopalganj_sadar_barfa_8102",
                "name": "Barfa",
                "nameBn": "বারফা",
                "postCode": "8102",
                "allowed": true
              },
              {
                "id": "po_gopalganj_sadar_chandradighalia_8013",
                "name": "Chandradighalia",
                "nameBn": "চন্দ্রদিঘলিয়া",
                "postCode": "8013",
                "allowed": true
              },
              {
                "id": "po_gopalganj_sadar_gopalganj_sadar_8100",
                "name": "Gopalganj Sadar",
                "nameBn": "গোপালগঞ্জ সদর",
                "postCode": "8100",
                "allowed": true
              },
              {
                "id": "po_gopalganj_sadar_ulpur_8101",
                "name": "Ulpur",
                "nameBn": "উলপুর",
                "postCode": "8101",
                "allowed": true
              }
            ]
          },
          {
            "id": "kashiani",
            "name": "Kashiani",
            "nameBn": "কাশিয়ানী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kashiani_jonapur_8133",
                "name": "Jonapur",
                "nameBn": "জোনাপুর",
                "postCode": "8133",
                "allowed": true
              },
              {
                "id": "po_kashiani_kashiani_8130",
                "name": "Kashiani",
                "nameBn": "কাশিয়ানী",
                "postCode": "8130",
                "allowed": true
              },
              {
                "id": "po_kashiani_ramdia_college_8131",
                "name": "Ramdia College",
                "nameBn": "রামদিয়া কলেজ",
                "postCode": "8131",
                "allowed": true
              },
              {
                "id": "po_kashiani_ratoil_8132",
                "name": "Ratoil",
                "nameBn": "রাতইল",
                "postCode": "8132",
                "allowed": true
              }
            ]
          },
          {
            "id": "kotalipara",
            "name": "Kotalipara",
            "nameBn": "কোটালীপাড়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kotalipara_kotalipara_8110",
                "name": "Kotalipara",
                "nameBn": "কোটালীপাড়া",
                "postCode": "8110",
                "allowed": true
              }
            ]
          },
          {
            "id": "muksudpur",
            "name": "Muksudpur",
            "nameBn": "মুকসুদপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_muksudpur_sadar_1000",
                "name": "Muksudpur Sadar",
                "nameBn": "মুকসুদপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "tungipara",
            "name": "Tungipara",
            "nameBn": "টুঙ্গিপাড়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_tungipara_patgati_8121",
                "name": "Patgati",
                "nameBn": "পাটগাতী",
                "postCode": "8121",
                "allowed": true
              },
              {
                "id": "po_tungipara_tungipara_8120",
                "name": "Tungipara",
                "nameBn": "টুঙ্গিপাড়া",
                "postCode": "8120",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "madaripur",
        "name": "Madaripur",
        "nameBn": "মাদারীপুর",
        "allowed": true,
        "upazilas": [
          {
            "id": "madaripur_sadar",
            "name": "Madaripur Sadar",
            "nameBn": "মাদারীপুর সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_madaripur_sadar_charmugria_7901",
                "name": "Charmugria",
                "nameBn": "চরমুগুরিয়া",
                "postCode": "7901",
                "allowed": true
              },
              {
                "id": "po_madaripur_sadar_habiganj_7903",
                "name": "Habiganj",
                "nameBn": "হবিগঞ্জ",
                "postCode": "7903",
                "allowed": true
              },
              {
                "id": "po_madaripur_sadar_kulpaddi_7902",
                "name": "Kulpaddi",
                "nameBn": "কুলপদ্দী",
                "postCode": "7902",
                "allowed": true
              },
              {
                "id": "po_madaripur_sadar_madaripur_sadar_7900",
                "name": "Madaripur Sadar",
                "nameBn": "মাদারীপুর সদর",
                "postCode": "7900",
                "allowed": true
              },
              {
                "id": "po_madaripur_sadar_mustafapur_7904",
                "name": "Mustafapur",
                "nameBn": "মোস্তফাপুর",
                "postCode": "7904",
                "allowed": true
              }
            ]
          },
          {
            "id": "kalkini",
            "name": "Kalkini",
            "nameBn": "কালকিনি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kalkini_kalkini_7920",
                "name": "Kalkini",
                "nameBn": "কালকিনি",
                "postCode": "7920",
                "allowed": true
              },
              {
                "id": "po_kalkini_sahabrampur_7921",
                "name": "Sahabrampur",
                "nameBn": "সাহাবরামপুর",
                "postCode": "7921",
                "allowed": true
              }
            ]
          },
          {
            "id": "rajoir",
            "name": "Rajoir",
            "nameBn": "রাজৈর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_rajoir_khalia_7911",
                "name": "Khalia",
                "nameBn": "খালিয়া",
                "postCode": "7911",
                "allowed": true
              },
              {
                "id": "po_rajoir_rajoir_7910",
                "name": "Rajoir",
                "nameBn": "রাজৈর",
                "postCode": "7910",
                "allowed": true
              }
            ]
          },
          {
            "id": "shibchar",
            "name": "Shibchar",
            "nameBn": "শিবচর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_shibchar_bahadurpur_7932",
                "name": "Bahadurpur",
                "nameBn": "বাহাদুরপুর",
                "postCode": "7932",
                "allowed": true
              },
              {
                "id": "po_shibchar_barhamganj_7930",
                "name": "Barhamganj",
                "nameBn": "শিবচর",
                "postCode": "7930",
                "allowed": true
              },
              {
                "id": "po_shibchar_nilaksmibandar_7931",
                "name": "Nilaksmibandar",
                "nameBn": "নীলক্ষ্মী বন্দর",
                "postCode": "7931",
                "allowed": true
              },
              {
                "id": "po_shibchar_umedpur_7933",
                "name": "Umedpur",
                "nameBn": "উমেদপুর",
                "postCode": "7933",
                "allowed": true
              }
            ]
          },
          {
            "id": "dasar",
            "name": "Dasar",
            "nameBn": "ডাসার",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dasar_sadar_1000",
                "name": "Dasar Sadar",
                "nameBn": "ডাসার সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "shariatpur",
        "name": "Shariatpur",
        "nameBn": "শরীয়তপুর",
        "allowed": true,
        "upazilas": [
          {
            "id": "shariatpur_sadar",
            "name": "Shariatpur Sadar",
            "nameBn": "শরীয়তপুর সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_shariatpur_sadar_sadar_1000",
                "name": "Shariatpur Sadar Sadar",
                "nameBn": "শরীয়তপুর সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "naria",
            "name": "Naria",
            "nameBn": "নড়িয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_naria_sadar_1000",
                "name": "Naria Sadar",
                "nameBn": "নড়িয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "zajira",
            "name": "Zajira",
            "nameBn": "জাজিরা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_zajira_sadar_1000",
                "name": "Zajira Sadar",
                "nameBn": "জাজিরা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "gosairhat",
            "name": "Gosairhat",
            "nameBn": "গোসাইরহাট",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_gosairhat_sadar_1000",
                "name": "Gosairhat Sadar",
                "nameBn": "গোসাইরহাট সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bhedarganj",
            "name": "Bhedarganj",
            "nameBn": "ভেদেরগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bhedarganj_sadar_1000",
                "name": "Bhedarganj Sadar",
                "nameBn": "ভেদেরগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "damudya",
            "name": "Damudya",
            "nameBn": "ডামুড্যা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_damudya_sadar_1000",
                "name": "Damudya Sadar",
                "nameBn": "ডামুড্যা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "rajbari",
        "name": "Rajbari",
        "nameBn": "রাজবাড়ী",
        "allowed": true,
        "upazilas": [
          {
            "id": "rajbari_sadar",
            "name": "Rajbari Sadar",
            "nameBn": "রাজবাড়ী সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_rajbari_sadar_sadar_1000",
                "name": "Rajbari Sadar Sadar",
                "nameBn": "রাজবাড়ী সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "baliakandi",
            "name": "Baliakandi",
            "nameBn": "বালিয়াকান্দি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_baliakandi_sadar_1000",
                "name": "Baliakandi Sadar",
                "nameBn": "বালিয়াকান্দি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "goalandaghat",
            "name": "Goalanda Ghat",
            "nameBn": "গোয়ালন্দ ঘাট",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_goalandaghat_sadar_1000",
                "name": "Goalanda Ghat Sadar",
                "nameBn": "গোয়ালন্দ ঘাট সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "pangsha",
            "name": "Pangsha",
            "nameBn": "পাংশা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_pangsha_sadar_1000",
                "name": "Pangsha Sadar",
                "nameBn": "পাংশা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kalukhali",
            "name": "Kalukhali",
            "nameBn": "কালুখালী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kalukhali_sadar_1000",
                "name": "Kalukhali Sadar",
                "nameBn": "কালুখালী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "chittagong",
    "name": "Chittagong",
    "nameBn": "চট্টগ্রাম",
    "allowed": true,
    "districts": [
      {
        "id": "chattogram",
        "name": "Chattogram",
        "nameBn": "চট্টগ্রাম",
        "allowed": true,
        "upazilas": [
          {
            "id": "ctg_sadar",
            "name": "Chattogram City",
            "nameBn": "চট্টগ্রাম নগর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_ctg_sadar_sadar_1000",
                "name": "Chattogram City Sadar",
                "nameBn": "চট্টগ্রাম নগর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "anwara",
            "name": "Anwara",
            "nameBn": "আনওয়ারা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_anwara_sadar_1000",
                "name": "Anwara Sadar",
                "nameBn": "আনওয়ারা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "banshkhali",
            "name": "Banshkhali",
            "nameBn": "বাঁশখালী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_banshkhali_sadar_1000",
                "name": "Banshkhali Sadar",
                "nameBn": "বাঁশখালী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "boalkhali",
            "name": "Boalkhali",
            "nameBn": "বোয়ালখালী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_boalkhali_sadar_1000",
                "name": "Boalkhali Sadar",
                "nameBn": "বোয়ালখালী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "chandanaish",
            "name": "Chandanaish",
            "nameBn": "চন্দনাইশ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_chandanaish_sadar_1000",
                "name": "Chandanaish Sadar",
                "nameBn": "চন্দনাইশ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "fatikchhari",
            "name": "Fatikchhari",
            "nameBn": "ফটিকছড়ি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_fatikchhari_sadar_1000",
                "name": "Fatikchhari Sadar",
                "nameBn": "ফটিকছড়ি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "hathazari",
            "name": "Hathazari",
            "nameBn": "হাঠহাজারী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_hathazari_sadar_1000",
                "name": "Hathazari Sadar",
                "nameBn": "হাঠহাজারী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "karnafuli",
            "name": "Karnafuli",
            "nameBn": "কর্ণফুলী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_karnafuli_sadar_1000",
                "name": "Karnafuli Sadar",
                "nameBn": "কর্ণফুলী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "lohagara_c",
            "name": "Lohagara",
            "nameBn": "লোহাগাড়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_lohagara_c_sadar_1000",
                "name": "Lohagara Sadar",
                "nameBn": "লোহাগাড়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "mirsarai",
            "name": "Mirsarai",
            "nameBn": "মীরসরাই",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_mirsarai_sadar_1000",
                "name": "Mirsarai Sadar",
                "nameBn": "মীরসরাই সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "patiya",
            "name": "Patiya",
            "nameBn": "পটিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_patiya_sadar_1000",
                "name": "Patiya Sadar",
                "nameBn": "পটিয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "rangunia",
            "name": "Rangunia",
            "nameBn": "রাঙ্গুনিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_rangunia_sadar_1000",
                "name": "Rangunia Sadar",
                "nameBn": "রাঙ্গুনিয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "raozan",
            "name": "Raozan",
            "nameBn": "রাউজান",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_raozan_sadar_1000",
                "name": "Raozan Sadar",
                "nameBn": "রাউজান সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sandwip",
            "name": "Sandwip",
            "nameBn": "সন্দ্বীপ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sandwip_sadar_1000",
                "name": "Sandwip Sadar",
                "nameBn": "সন্দ্বীপ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "satkania",
            "name": "Satkania",
            "nameBn": "সাতকানিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_satkania_sadar_1000",
                "name": "Satkania Sadar",
                "nameBn": "সাতকানিয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sitakunda",
            "name": "Sitakunda",
            "nameBn": "সীতাকুণ্ড",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sitakunda_sadar_1000",
                "name": "Sitakunda Sadar",
                "nameBn": "সীতাকুণ্ড সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "coxsbazar",
        "name": "Cox's Bazar",
        "nameBn": "কক্সবাজার",
        "allowed": true,
        "upazilas": [
          {
            "id": "coxsbazar_sadar",
            "name": "Cox's Bazar Sadar",
            "nameBn": "কক্সবাজার সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_coxsbazar_sadar_sadar_1000",
                "name": "Cox's Bazar Sadar Sadar",
                "nameBn": "কক্সবাজার সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "chakaria",
            "name": "Chakaria",
            "nameBn": "চকোরিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_chakaria_sadar_1000",
                "name": "Chakaria Sadar",
                "nameBn": "চকোরিয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "pekua",
            "name": "Pekua",
            "nameBn": "পেকুয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_pekua_sadar_1000",
                "name": "Pekua Sadar",
                "nameBn": "পেকুয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "ramu",
            "name": "Ramu",
            "nameBn": "রামু",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_ramu_sadar_1000",
                "name": "Ramu Sadar",
                "nameBn": "রামু সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "teknaf",
            "name": "Teknaf",
            "nameBn": "টেকনাফ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_teknaf_sadar_1000",
                "name": "Teknaf Sadar",
                "nameBn": "টেকনাফ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "ukhia",
            "name": "Ukhia",
            "nameBn": "উখিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_ukhia_sadar_1000",
                "name": "Ukhia Sadar",
                "nameBn": "উখিয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "maheshkhali",
            "name": "Maheshkhali",
            "nameBn": "মহেশখালী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_maheshkhali_sadar_1000",
                "name": "Maheshkhali Sadar",
                "nameBn": "মহেশখালী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kutubdia",
            "name": "Kutubdia",
            "nameBn": "কুতুবদিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kutubdia_sadar_1000",
                "name": "Kutubdia Sadar",
                "nameBn": "কুতুবদিয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "eidgaon",
            "name": "Eidgaon",
            "nameBn": "ঈদগাঁও",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_eidgaon_sadar_1000",
                "name": "Eidgaon Sadar",
                "nameBn": "ঈদগাঁও সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "cumilla",
        "name": "Cumilla",
        "nameBn": "কুমিল্লা",
        "allowed": true,
        "upazilas": [
          {
            "id": "cumilla_sadar",
            "name": "Cumilla Sadar",
            "nameBn": "কুমিল্লা সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_cumilla_sadar_sadar_1000",
                "name": "Cumilla Sadar Sadar",
                "nameBn": "কুমিল্লা সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "barura",
            "name": "Barura",
            "nameBn": "বরুড়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_barura_sadar_1000",
                "name": "Barura Sadar",
                "nameBn": "বরুড়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "brahmanpara",
            "name": "Brahmanpara",
            "nameBn": "ব্রাহ্মণপাড়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_brahmanpara_sadar_1000",
                "name": "Brahmanpara Sadar",
                "nameBn": "ব্রাহ্মণপাড়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "burichang",
            "name": "Burichang",
            "nameBn": "বুড়িচং",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_burichang_sadar_1000",
                "name": "Burichang Sadar",
                "nameBn": "বুড়িচং সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "chandina",
            "name": "Chandina",
            "nameBn": "চান্দিনা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_chandina_sadar_1000",
                "name": "Chandina Sadar",
                "nameBn": "চান্দিনা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "chauddagram",
            "name": "Chauddagram",
            "nameBn": "চৌদ্দগ্রাম",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_chauddagram_sadar_1000",
                "name": "Chauddagram Sadar",
                "nameBn": "চৌদ্দগ্রাম সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "daudkandi",
            "name": "Daudkandi",
            "nameBn": "দাউদকান্দি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_daudkandi_sadar_1000",
                "name": "Daudkandi Sadar",
                "nameBn": "দাউদকান্দি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "debidwar",
            "name": "Debidwar",
            "nameBn": "দেবিদ্বার",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_debidwar_sadar_1000",
                "name": "Debidwar Sadar",
                "nameBn": "দেবিদ্বার সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "homna",
            "name": "Homna",
            "nameBn": "হোমনা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_homna_sadar_1000",
                "name": "Homna Sadar",
                "nameBn": "হোমনা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "laksam",
            "name": "Laksam",
            "nameBn": "লাকসাম",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_laksam_sadar_1000",
                "name": "Laksam Sadar",
                "nameBn": "লাকসাম সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "lalmai",
            "name": "Lalmai",
            "nameBn": "লালমাই",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_lalmai_sadar_1000",
                "name": "Lalmai Sadar",
                "nameBn": "লালমাই সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "monohargonj",
            "name": "Monohargonj",
            "nameBn": "মনোহরগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_monohargonj_sadar_1000",
                "name": "Monohargonj Sadar",
                "nameBn": "মনোহরগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "meghna",
            "name": "Meghna",
            "nameBn": "মেঘনা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_meghna_sadar_1000",
                "name": "Meghna Sadar",
                "nameBn": "মেঘনা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "muradnagar",
            "name": "Muradnagar",
            "nameBn": "মুরাদনগর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_muradnagar_sadar_1000",
                "name": "Muradnagar Sadar",
                "nameBn": "মুরাদনগর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "nangalkot",
            "name": "Nangalkot",
            "nameBn": "নাঙ্গলকোট",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_nangalkot_sadar_1000",
                "name": "Nangalkot Sadar",
                "nameBn": "নাঙ্গলকোট সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "titas",
            "name": "Titas",
            "nameBn": "তিতাস",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_titas_sadar_1000",
                "name": "Titas Sadar",
                "nameBn": "তিতাস সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "feni",
        "name": "Feni",
        "nameBn": "ফেনী",
        "allowed": true,
        "upazilas": [
          {
            "id": "feni_sadar",
            "name": "Feni Sadar",
            "nameBn": "ফেনী সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_feni_sadar_sadar_1000",
                "name": "Feni Sadar Sadar",
                "nameBn": "ফেনী সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "chhagalnaiya",
            "name": "Chhagalnaiya",
            "nameBn": "ছাগলনাইয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_chhagalnaiya_sadar_1000",
                "name": "Chhagalnaiya Sadar",
                "nameBn": "ছাগলনাইয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "daganbhuiyan",
            "name": "Daganbhuiyan",
            "nameBn": "দাগনভূঞা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_daganbhuiyan_sadar_1000",
                "name": "Daganbhuiyan Sadar",
                "nameBn": "দাগনভূঞা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "parshuram",
            "name": "Parshuram",
            "nameBn": "পরশুরাম",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_parshuram_sadar_1000",
                "name": "Parshuram Sadar",
                "nameBn": "পরশুরাম সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sonagazi",
            "name": "Sonagazi",
            "nameBn": "সোনাগাজী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sonagazi_sadar_1000",
                "name": "Sonagazi Sadar",
                "nameBn": "সোনাগাজী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "fulgazi",
            "name": "Fulgazi",
            "nameBn": "ফুলগাজী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_fulgazi_sadar_1000",
                "name": "Fulgazi Sadar",
                "nameBn": "ফুলগাজী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "noakhali",
        "name": "Noakhali",
        "nameBn": "নোয়াখালী",
        "allowed": true,
        "upazilas": [
          {
            "id": "noakhali_sadar",
            "name": "Noakhali Sadar",
            "nameBn": "নোয়াখালী সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_noakhali_sadar_sadar_1000",
                "name": "Noakhali Sadar Sadar",
                "nameBn": "নোয়াখালী সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "begumganj",
            "name": "Begumganj",
            "nameBn": "বেগমগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_begumganj_sadar_1000",
                "name": "Begumganj Sadar",
                "nameBn": "বেগমগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "chatkhil",
            "name": "Chatkhil",
            "nameBn": "চাটখিল",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_chatkhil_sadar_1000",
                "name": "Chatkhil Sadar",
                "nameBn": "চাটখিল সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "companiganj_n",
            "name": "Companiganj",
            "nameBn": "কোম্পানীগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_companiganj_n_sadar_1000",
                "name": "Companiganj Sadar",
                "nameBn": "কোম্পানীগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "hatiya",
            "name": "Hatiya",
            "nameBn": "হাতিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_hatiya_sadar_1000",
                "name": "Hatiya Sadar",
                "nameBn": "হাতিয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "senbagh",
            "name": "Senbagh",
            "nameBn": "সেনবাগ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_senbagh_sadar_1000",
                "name": "Senbagh Sadar",
                "nameBn": "সেনবাগ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "subarnachar",
            "name": "Subarnachar",
            "nameBn": "সুবর্ণচর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_subarnachar_sadar_1000",
                "name": "Subarnachar Sadar",
                "nameBn": "সুবর্ণচর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sonaimuri",
            "name": "Sonaimuri",
            "nameBn": "সোনাইমুড়ী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sonaimuri_sadar_1000",
                "name": "Sonaimuri Sadar",
                "nameBn": "সোনাইমুড়ী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kabirhat",
            "name": "Kabirhat",
            "nameBn": "কবিরহাট",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kabirhat_sadar_1000",
                "name": "Kabirhat Sadar",
                "nameBn": "কবিরহাট সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "lakshmipur",
        "name": "Lakshmipur",
        "nameBn": "লক্ষ্মীপুর",
        "allowed": true,
        "upazilas": [
          {
            "id": "lakshmipur_sadar",
            "name": "Lakshmipur Sadar",
            "nameBn": "লক্ষ্মীপুর সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_lakshmipur_sadar_sadar_1000",
                "name": "Lakshmipur Sadar Sadar",
                "nameBn": "লক্ষ্মীপুর সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "raipur",
            "name": "Raipur",
            "nameBn": "রায়পুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_raipur_sadar_1000",
                "name": "Raipur Sadar",
                "nameBn": "রায়পুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "ramganj",
            "name": "Ramganj",
            "nameBn": "রামগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_ramganj_sadar_1000",
                "name": "Ramganj Sadar",
                "nameBn": "রামগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "ramgati",
            "name": "Ramgati",
            "nameBn": "রামগতি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_ramgati_sadar_1000",
                "name": "Ramgati Sadar",
                "nameBn": "রামগতি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kamalnagar",
            "name": "Kamalnagar",
            "nameBn": "কমলনগর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kamalnagar_sadar_1000",
                "name": "Kamalnagar Sadar",
                "nameBn": "কমলনগর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "chandpur",
        "name": "Chandpur",
        "nameBn": "চাঁদপুর",
        "allowed": true,
        "upazilas": [
          {
            "id": "chandpur_sadar",
            "name": "Chandpur Sadar",
            "nameBn": "চাঁদপুর সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_chandpur_sadar_sadar_1000",
                "name": "Chandpur Sadar Sadar",
                "nameBn": "চাঁদপুর সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "faridganj",
            "name": "Faridganj",
            "nameBn": "ফরিদগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_faridganj_sadar_1000",
                "name": "Faridganj Sadar",
                "nameBn": "ফরিদগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "haimchar",
            "name": "Haimchar",
            "nameBn": "হাইমচর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_haimchar_sadar_1000",
                "name": "Haimchar Sadar",
                "nameBn": "হাইমচর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "haziganj",
            "name": "Haziganj",
            "nameBn": "হাাজীগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_haziganj_sadar_1000",
                "name": "Haziganj Sadar",
                "nameBn": "হাাজীগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kachua_c",
            "name": "Kachua",
            "nameBn": "কচুয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kachua_c_sadar_1000",
                "name": "Kachua Sadar",
                "nameBn": "কচুয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "matlab_dakshin",
            "name": "Matlab Dakshin",
            "nameBn": "মতলব দক্ষিণ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_matlab_dakshin_sadar_1000",
                "name": "Matlab Dakshin Sadar",
                "nameBn": "মতলব দক্ষিণ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "matlab_uttar",
            "name": "Matlab Uttar",
            "nameBn": "মতলব উত্তর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_matlab_uttar_sadar_1000",
                "name": "Matlab Uttar Sadar",
                "nameBn": "মতলব উত্তর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "shahrasti",
            "name": "Shahrasti",
            "nameBn": "শাহরাস্তি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_shahrasti_sadar_1000",
                "name": "Shahrasti Sadar",
                "nameBn": "শাহরাস্তি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "brahmanbaria",
        "name": "Brahmanbaria",
        "nameBn": "ব্রাহ্মণবাড়িয়া",
        "allowed": true,
        "upazilas": [
          {
            "id": "brahmanbaria_sadar",
            "name": "Brahmanbaria Sadar",
            "nameBn": "ব্রাহ্মণবাড়িয়া সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_brahmanbaria_sadar_sadar_1000",
                "name": "Brahmanbaria Sadar Sadar",
                "nameBn": "ব্রাহ্মণবাড়িয়া সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "ashuganj",
            "name": "Ashuganj",
            "nameBn": "আশুগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_ashuganj_sadar_1000",
                "name": "Ashuganj Sadar",
                "nameBn": "আশুগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bancharampur",
            "name": "Bancharampur",
            "nameBn": "বাঞ্ছারামপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bancharampur_sadar_1000",
                "name": "Bancharampur Sadar",
                "nameBn": "বাঞ্ছারামপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bijoynagar",
            "name": "Bijoynagar",
            "nameBn": "বিজয়নগর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bijoynagar_sadar_1000",
                "name": "Bijoynagar Sadar",
                "nameBn": "বিজয়নগর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kasba",
            "name": "Kasba",
            "nameBn": "কসবা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kasba_sadar_1000",
                "name": "Kasba Sadar",
                "nameBn": "কসবা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "nabinagar",
            "name": "Nabinagar",
            "nameBn": "নবীনগর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_nabinagar_sadar_1000",
                "name": "Nabinagar Sadar",
                "nameBn": "নবীনগর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "nasirnagar",
            "name": "Nasirnagar",
            "nameBn": "নাসিরনগর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_nasirnagar_sadar_1000",
                "name": "Nasirnagar Sadar",
                "nameBn": "নাসিরনগর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sarail",
            "name": "Sarail",
            "nameBn": "সরাইল",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sarail_sadar_1000",
                "name": "Sarail Sadar",
                "nameBn": "সরাইল সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "akhaura",
            "name": "Akhaura",
            "nameBn": "আখাউড়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_akhaura_sadar_1000",
                "name": "Akhaura Sadar",
                "nameBn": "আখাউড়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "khagrachhari",
        "name": "Khagrachhari",
        "nameBn": "খাগড়াছড়ি",
        "allowed": true,
        "upazilas": [
          {
            "id": "khagrachhari_sadar",
            "name": "Khagrachhari Sadar",
            "nameBn": "খাগড়াছড়ি সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_khagrachhari_sadar_sadar_1000",
                "name": "Khagrachhari Sadar Sadar",
                "nameBn": "খাগড়াছড়ি সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "dighinala",
            "name": "Dighinala",
            "nameBn": "দিঘীনালা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dighinala_sadar_1000",
                "name": "Dighinala Sadar",
                "nameBn": "দিঘীনালা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "lakchhari",
            "name": "Lakchhari",
            "nameBn": "লক্ষ্মীছড়ি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_lakchhari_sadar_1000",
                "name": "Lakchhari Sadar",
                "nameBn": "লক্ষ্মীছড়ি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "mahalchhari",
            "name": "Mahalchhari",
            "nameBn": "মহালছড়ি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_mahalchhari_sadar_1000",
                "name": "Mahalchhari Sadar",
                "nameBn": "মহালছড়ি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "manikchhari",
            "name": "Manikchhari",
            "nameBn": "মানিকছড়ি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_manikchhari_sadar_1000",
                "name": "Manikchhari Sadar",
                "nameBn": "মানিকছড়ি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "matiranga",
            "name": "Matiranga",
            "nameBn": "মাটিরাঙ্গা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_matiranga_sadar_1000",
                "name": "Matiranga Sadar",
                "nameBn": "মাটিরাঙ্গা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "panchhari",
            "name": "Panchhari",
            "nameBn": "পানছড়ি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_panchhari_sadar_1000",
                "name": "Panchhari Sadar",
                "nameBn": "পানছড়ি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "ramgarh",
            "name": "Ramgarh",
            "nameBn": "রামগড়",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_ramgarh_sadar_1000",
                "name": "Ramgarh Sadar",
                "nameBn": "রামগড় সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "guimara",
            "name": "Guimara",
            "nameBn": "গুইমারা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_guimara_sadar_1000",
                "name": "Guimara Sadar",
                "nameBn": "গুইমারা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "rangamati",
        "name": "Rangamati",
        "nameBn": "রাঙ্গামাটি",
        "allowed": true,
        "upazilas": [
          {
            "id": "rangamati_sadar",
            "name": "Rangamati Sadar",
            "nameBn": "রাঙ্গামাটি সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_rangamati_sadar_sadar_1000",
                "name": "Rangamati Sadar Sadar",
                "nameBn": "রাঙ্গামাটি সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "belaichhari",
            "name": "Belaichhari",
            "nameBn": "বিলাইছড়ি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_belaichhari_sadar_1000",
                "name": "Belaichhari Sadar",
                "nameBn": "বিলাইছড়ি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "barkal",
            "name": "Barkal",
            "nameBn": "বরকল",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_barkal_sadar_1000",
                "name": "Barkal Sadar",
                "nameBn": "বরকল সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "baghaichhari",
            "name": "Baghaichhari",
            "nameBn": "বাঘাইছড়ি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_baghaichhari_sadar_1000",
                "name": "Baghaichhari Sadar",
                "nameBn": "বাঘাইছড়ি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "juraichhari",
            "name": "Juraichhari",
            "nameBn": "জুরাইছড়ি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_juraichhari_sadar_1000",
                "name": "Juraichhari Sadar",
                "nameBn": "জুরাইছড়ি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kaptai",
            "name": "Kaptai",
            "nameBn": "কাপ্তাই",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kaptai_sadar_1000",
                "name": "Kaptai Sadar",
                "nameBn": "কাপ্তাই সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kawkhali_r",
            "name": "Kawkhali",
            "nameBn": "কাউখালী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kawkhali_r_sadar_1000",
                "name": "Kawkhali Sadar",
                "nameBn": "কাউখালী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "langadu",
            "name": "Langadu",
            "nameBn": "লংগদু",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_langadu_sadar_1000",
                "name": "Langadu Sadar",
                "nameBn": "লংগদু সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "naniarchar",
            "name": "Naniarchar",
            "nameBn": "নানিয়ারচর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_naniarchar_sadar_1000",
                "name": "Naniarchar Sadar",
                "nameBn": "নানিয়ারচর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "rajasthali",
            "name": "Rajasthali",
            "nameBn": "রাজস্থলী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_rajasthali_sadar_1000",
                "name": "Rajasthali Sadar",
                "nameBn": "রাজস্থলী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "bandarban",
        "name": "Bandarban",
        "nameBn": "বান্দরবান",
        "allowed": true,
        "upazilas": [
          {
            "id": "bandarban_sadar",
            "name": "Bandarban Sadar",
            "nameBn": "বান্দরবান সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bandarban_sadar_sadar_1000",
                "name": "Bandarban Sadar Sadar",
                "nameBn": "বান্দরবান সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "alikadam",
            "name": "Alikadam",
            "nameBn": "আলীকদম",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_alikadam_sadar_1000",
                "name": "Alikadam Sadar",
                "nameBn": "আলীকদম সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "naikhongchhari",
            "name": "Naikhongchhari",
            "nameBn": "নাইক্ষ্যংছড়ি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_naikhongchhari_sadar_1000",
                "name": "Naikhongchhari Sadar",
                "nameBn": "নাইক্ষ্যংছড়ি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "rowangchhari",
            "name": "Rowangchhari",
            "nameBn": "রোয়াংছড়ি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_rowangchhari_sadar_1000",
                "name": "Rowangchhari Sadar",
                "nameBn": "রোয়াংছড়ি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "ruma",
            "name": "Ruma",
            "nameBn": "রুমা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_ruma_sadar_1000",
                "name": "Ruma Sadar",
                "nameBn": "রুমা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "thanchi",
            "name": "Thanchi",
            "nameBn": "থানচি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_thanchi_sadar_1000",
                "name": "Thanchi Sadar",
                "nameBn": "থানচি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "lama",
            "name": "Lama",
            "nameBn": "লামা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_lama_sadar_1000",
                "name": "Lama Sadar",
                "nameBn": "লামা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "rajshahi",
    "name": "Rajshahi",
    "nameBn": "রাজশাহী",
    "allowed": true,
    "districts": [
      {
        "id": "rajshahi_d",
        "name": "Rajshahi",
        "nameBn": "রাজশাহী",
        "allowed": true,
        "upazilas": [
          {
            "id": "rajshahi_sadar",
            "name": "Rajshahi City",
            "nameBn": "রাজশাহী নগর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_rajshahi_sadar_sadar_1000",
                "name": "Rajshahi City Sadar",
                "nameBn": "রাজশাহী নগর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bagha",
            "name": "Bagha",
            "nameBn": "বাঘা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bagha_sadar_1000",
                "name": "Bagha Sadar",
                "nameBn": "বাঘা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bagmara",
            "name": "Bagmara",
            "nameBn": "বাগমারা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bagmara_sadar_1000",
                "name": "Bagmara Sadar",
                "nameBn": "বাগমারা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "charghat",
            "name": "Charghat",
            "nameBn": "চারঘাট",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_charghat_sadar_1000",
                "name": "Charghat Sadar",
                "nameBn": "চারঘাট সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "durgapur_r",
            "name": "Durgapur",
            "nameBn": "দুর্গাপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_durgapur_r_sadar_1000",
                "name": "Durgapur Sadar",
                "nameBn": "দুর্গাপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "godagari",
            "name": "Godagari",
            "nameBn": "গোদাগাড়ী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_godagari_sadar_1000",
                "name": "Godagari Sadar",
                "nameBn": "গোদাগাড়ী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "mohanpur",
            "name": "Mohanpur",
            "nameBn": "মোহনপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_mohanpur_sadar_1000",
                "name": "Mohanpur Sadar",
                "nameBn": "মোহনপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "paba",
            "name": "Paba",
            "nameBn": "পবা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_paba_sadar_1000",
                "name": "Paba Sadar",
                "nameBn": "পবা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "puthia",
            "name": "Puthia",
            "nameBn": "পুঠিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_puthia_sadar_1000",
                "name": "Puthia Sadar",
                "nameBn": "পুঠিয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "tanore",
            "name": "Tanore",
            "nameBn": "তানোর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_tanore_sadar_1000",
                "name": "Tanore Sadar",
                "nameBn": "তানোর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "bogura",
        "name": "Bogura",
        "nameBn": "বগুড়া",
        "allowed": true,
        "upazilas": [
          {
            "id": "bogura_sadar",
            "name": "Bogura Sadar",
            "nameBn": "বগুড়া সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bogura_sadar_sadar_1000",
                "name": "Bogura Sadar Sadar",
                "nameBn": "বগুড়া সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "adamdighi",
            "name": "Adamdighi",
            "nameBn": "আদমদীঘি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_adamdighi_sadar_1000",
                "name": "Adamdighi Sadar",
                "nameBn": "আদমদীঘি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "dhunat",
            "name": "Dhunat",
            "nameBn": "ধুনট",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dhunat_sadar_1000",
                "name": "Dhunat Sadar",
                "nameBn": "ধুনট সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "dupchanchia",
            "name": "Dupchanchia",
            "nameBn": "দুপচাঁচিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dupchanchia_sadar_1000",
                "name": "Dupchanchia Sadar",
                "nameBn": "দুপচাঁচিয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "gabtali",
            "name": "Gabtali",
            "nameBn": "গাবতলী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_gabtali_sadar_1000",
                "name": "Gabtali Sadar",
                "nameBn": "গাবতলী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kahaloo",
            "name": "Kahaloo",
            "nameBn": "কাহালু",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kahaloo_sadar_1000",
                "name": "Kahaloo Sadar",
                "nameBn": "কাহালু সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "nandigram",
            "name": "Nandigram",
            "nameBn": "নন্দীগ্রাম",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_nandigram_sadar_1000",
                "name": "Nandigram Sadar",
                "nameBn": "নন্দীগ্রাম সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sariakandi",
            "name": "Sariakandi",
            "nameBn": "সারিয়াকান্দি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sariakandi_sadar_1000",
                "name": "Sariakandi Sadar",
                "nameBn": "সারিয়াকান্দি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "shajahanpur",
            "name": "Shajahanpur",
            "nameBn": "শাহজাহানপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_shajahanpur_sadar_1000",
                "name": "Shajahanpur Sadar",
                "nameBn": "শাহজাহানপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sherpur_b",
            "name": "Sherpur",
            "nameBn": "শেরপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sherpur_b_sadar_1000",
                "name": "Sherpur Sadar",
                "nameBn": "শেরপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "shibganj_b",
            "name": "Shibganj",
            "nameBn": "শিবগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_shibganj_b_sadar_1000",
                "name": "Shibganj Sadar",
                "nameBn": "শিবগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sonatala",
            "name": "Sonatala",
            "nameBn": "সোনাতলা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sonatala_sadar_1000",
                "name": "Sonatala Sadar",
                "nameBn": "সোনাতলা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "pabna",
        "name": "Pabna",
        "nameBn": "পাবনা",
        "allowed": true,
        "upazilas": [
          {
            "id": "pabna_sadar",
            "name": "Pabna Sadar",
            "nameBn": "পাবনা সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_pabna_sadar_sadar_1000",
                "name": "Pabna Sadar Sadar",
                "nameBn": "পাবনা সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "atgharia",
            "name": "Atgharia",
            "nameBn": "আটঘরিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_atgharia_sadar_1000",
                "name": "Atgharia Sadar",
                "nameBn": "আটঘরিয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bera",
            "name": "Bera",
            "nameBn": "বেড়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bera_sadar_1000",
                "name": "Bera Sadar",
                "nameBn": "বেড়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bhangura",
            "name": "Bhangura",
            "nameBn": "ভাঙ্গুড়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bhangura_sadar_1000",
                "name": "Bhangura Sadar",
                "nameBn": "ভাঙ্গুড়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "chatmohar",
            "name": "Chatmohar",
            "nameBn": "চাটমোহর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_chatmohar_sadar_1000",
                "name": "Chatmohar Sadar",
                "nameBn": "চাটমোহর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "faridpur_p",
            "name": "Faridpur",
            "nameBn": "ফরিদপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_faridpur_p_sadar_1000",
                "name": "Faridpur Sadar",
                "nameBn": "ফরিদপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "ishwardi",
            "name": "Ishwardi",
            "nameBn": "ঈশ্বরদী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_ishwardi_sadar_1000",
                "name": "Ishwardi Sadar",
                "nameBn": "ঈশ্বরদী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "santhia",
            "name": "Santhia",
            "nameBn": "সাঁথিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_santhia_sadar_1000",
                "name": "Santhia Sadar",
                "nameBn": "সাঁথিয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sujanagar",
            "name": "Sujanagar",
            "nameBn": "সুজানগর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sujanagar_sadar_1000",
                "name": "Sujanagar Sadar",
                "nameBn": "সুজানগর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "sirajganj",
        "name": "Sirajganj",
        "nameBn": "সিরাজগঞ্জ",
        "allowed": true,
        "upazilas": [
          {
            "id": "sirajganj_sadar",
            "name": "Sirajganj Sadar",
            "nameBn": "সিরাজগঞ্জ সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sirajganj_sadar_sadar_1000",
                "name": "Sirajganj Sadar Sadar",
                "nameBn": "সিরাজগঞ্জ সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "belkuchi",
            "name": "Belkuchi",
            "nameBn": "বেলকুচি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_belkuchi_sadar_1000",
                "name": "Belkuchi Sadar",
                "nameBn": "বেলকুচি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "chauhali",
            "name": "Chauhali",
            "nameBn": "চৌহালী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_chauhali_sadar_1000",
                "name": "Chauhali Sadar",
                "nameBn": "চৌহালী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kamarkhanda",
            "name": "Kamarkhanda",
            "nameBn": "কামারখন্দ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kamarkhanda_sadar_1000",
                "name": "Kamarkhanda Sadar",
                "nameBn": "কামারখন্দ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kazipur",
            "name": "Kazipur",
            "nameBn": "কাজীপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kazipur_sadar_1000",
                "name": "Kazipur Sadar",
                "nameBn": "কাজীপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "raiganj",
            "name": "Raiganj",
            "nameBn": "রায়গঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_raiganj_sadar_1000",
                "name": "Raiganj Sadar",
                "nameBn": "রায়গঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "shahjadpur",
            "name": "Shahjadpur",
            "nameBn": "শাহজাদপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_shahjadpur_sadar_1000",
                "name": "Shahjadpur Sadar",
                "nameBn": "শাহজাদপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "tarash",
            "name": "Tarash",
            "nameBn": "তাড়াশ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_tarash_sadar_1000",
                "name": "Tarash Sadar",
                "nameBn": "তাড়াশ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "ullahpara",
            "name": "Ullahpara",
            "nameBn": "উল্লাপাড়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_ullahpara_sadar_1000",
                "name": "Ullahpara Sadar",
                "nameBn": "উল্লাপাড়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "natore",
        "name": "Natore",
        "nameBn": "নাটোর",
        "allowed": true,
        "upazilas": [
          {
            "id": "natore_sadar",
            "name": "Natore Sadar",
            "nameBn": "নাটোর সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_natore_sadar_sadar_1000",
                "name": "Natore Sadar Sadar",
                "nameBn": "নাটোর সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bagatipara",
            "name": "Bagatipara",
            "nameBn": "বাগাতিপাড়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bagatipara_sadar_1000",
                "name": "Bagatipara Sadar",
                "nameBn": "বাগাতিপাড়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "baraigram",
            "name": "Baraigram",
            "nameBn": "বড়াইগ্রাম",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_baraigram_sadar_1000",
                "name": "Baraigram Sadar",
                "nameBn": "বড়াইগ্রাম সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "gurudaspur",
            "name": "Gurudaspur",
            "nameBn": "গুরুদাসপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_gurudaspur_sadar_1000",
                "name": "Gurudaspur Sadar",
                "nameBn": "গুরুদাসপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "lalpur",
            "name": "Lalpur",
            "nameBn": "লালপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_lalpur_sadar_1000",
                "name": "Lalpur Sadar",
                "nameBn": "লালপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "singra",
            "name": "Singra",
            "nameBn": "সিঙ্গড়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_singra_sadar_1000",
                "name": "Singra Sadar",
                "nameBn": "সিঙ্গড়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "naldanga",
            "name": "Naldanga",
            "nameBn": "নলডাঙ্গা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_naldanga_sadar_1000",
                "name": "Naldanga Sadar",
                "nameBn": "নলডাঙ্গা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "naogaon",
        "name": "Naogaon",
        "nameBn": "নওগাঁ",
        "allowed": true,
        "upazilas": [
          {
            "id": "naogaon_sadar",
            "name": "Naogaon Sadar",
            "nameBn": "নওগাঁ সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_naogaon_sadar_sadar_1000",
                "name": "Naogaon Sadar Sadar",
                "nameBn": "নওগাঁ সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "atrai",
            "name": "Atrai",
            "nameBn": "আত্রাই",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_atrai_sadar_1000",
                "name": "Atrai Sadar",
                "nameBn": "আত্রাই সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "badalgachhi",
            "name": "Badalgachhi",
            "nameBn": "বদলগাছী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_badalgachhi_sadar_1000",
                "name": "Badalgachhi Sadar",
                "nameBn": "বদলগাছী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "dhamoirhat",
            "name": "Dhamoirhat",
            "nameBn": "ধামইরহাট",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dhamoirhat_sadar_1000",
                "name": "Dhamoirhat Sadar",
                "nameBn": "ধামইরহাট সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "manda",
            "name": "Manda",
            "nameBn": "মান্দা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_manda_sadar_1000",
                "name": "Manda Sadar",
                "nameBn": "মান্দা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "mahadevpur",
            "name": "Mahadevpur",
            "nameBn": "মহাদেবপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_mahadevpur_sadar_1000",
                "name": "Mahadevpur Sadar",
                "nameBn": "মহাদেবপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "niamatpur",
            "name": "Niamatpur",
            "nameBn": "নিয়ামতপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_niamatpur_sadar_1000",
                "name": "Niamatpur Sadar",
                "nameBn": "নিয়ামতপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "patnitala",
            "name": "Patnitala",
            "nameBn": "পত্নীতলা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_patnitala_sadar_1000",
                "name": "Patnitala Sadar",
                "nameBn": "পত্নীতলা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "porsha",
            "name": "Porsha",
            "nameBn": "পোরশা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_porsha_sadar_1000",
                "name": "Porsha Sadar",
                "nameBn": "পোরশা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "raninagar",
            "name": "Raninagar",
            "nameBn": "রানীনগর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_raninagar_sadar_1000",
                "name": "Raninagar Sadar",
                "nameBn": "রানীনগর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sapahar",
            "name": "Sapahar",
            "nameBn": "সাপাহার",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sapahar_sadar_1000",
                "name": "Sapahar Sadar",
                "nameBn": "সাপাহার সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "chapainawabganj",
        "name": "Chapainawabganj",
        "nameBn": "চাঁপাইনবাবগঞ্জ",
        "allowed": true,
        "upazilas": [
          {
            "id": "cn_sadar",
            "name": "Chapainawabganj Sadar",
            "nameBn": "চাঁপাইনবাবগঞ্জ সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_cn_sadar_sadar_1000",
                "name": "Chapainawabganj Sadar Sadar",
                "nameBn": "চাঁপাইনবাবগঞ্জ সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bholahat",
            "name": "Bholahat",
            "nameBn": "ভোলাহাট",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bholahat_sadar_1000",
                "name": "Bholahat Sadar",
                "nameBn": "ভোলাহাট সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "gomastapur",
            "name": "Gomastapur",
            "nameBn": "গোমস্তাপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_gomastapur_sadar_1000",
                "name": "Gomastapur Sadar",
                "nameBn": "গোমস্তাপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "nachole",
            "name": "Nachole",
            "nameBn": "নাচোল",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_nachole_sadar_1000",
                "name": "Nachole Sadar",
                "nameBn": "নাচোল সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "shibganj_c",
            "name": "Shibganj",
            "nameBn": "শিবগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_shibganj_c_sadar_1000",
                "name": "Shibganj Sadar",
                "nameBn": "শিবগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "joypurhat",
        "name": "Joypurhat",
        "nameBn": "জয়পুরহাট",
        "allowed": true,
        "upazilas": [
          {
            "id": "joypurhat_sadar",
            "name": "Joypurhat Sadar",
            "nameBn": "জয়পুরহাট সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_joypurhat_sadar_sadar_1000",
                "name": "Joypurhat Sadar Sadar",
                "nameBn": "জয়পুরহাট সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "akkelpur",
            "name": "Akkelpur",
            "nameBn": "আক্কেলপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_akkelpur_sadar_1000",
                "name": "Akkelpur Sadar",
                "nameBn": "আক্কেলপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kalai",
            "name": "Kalai",
            "nameBn": "কালাই",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kalai_sadar_1000",
                "name": "Kalai Sadar",
                "nameBn": "কালাই সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "khetlal",
            "name": "Khetlal",
            "nameBn": "খেতলাল",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_khetlal_sadar_1000",
                "name": "Khetlal Sadar",
                "nameBn": "খেতলাল সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "panchbibi",
            "name": "Panchbibi",
            "nameBn": "পাঁচবিবি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_panchbibi_sadar_1000",
                "name": "Panchbibi Sadar",
                "nameBn": "পাঁচবিবি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "khulna",
    "name": "Khulna",
    "nameBn": "খুলনা",
    "allowed": true,
    "districts": [
      {
        "id": "khulna_d",
        "name": "Khulna",
        "nameBn": "খুলনা",
        "allowed": true,
        "upazilas": [
          {
            "id": "khulna_sadar",
            "name": "Khulna City",
            "nameBn": "খুলনা নগর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_khulna_sadar_sadar_1000",
                "name": "Khulna City Sadar",
                "nameBn": "খুলনা নগর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "batiaghata",
            "name": "Batiaghata",
            "nameBn": "বটিয়াঘাটা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_batiaghata_sadar_1000",
                "name": "Batiaghata Sadar",
                "nameBn": "বটিয়াঘাটা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "dacope",
            "name": "Dacope",
            "nameBn": "দাকোপ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dacope_sadar_1000",
                "name": "Dacope Sadar",
                "nameBn": "দাকোপ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "dumuria",
            "name": "Dumuria",
            "nameBn": "ডুমুরিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dumuria_sadar_1000",
                "name": "Dumuria Sadar",
                "nameBn": "ডুমুরিয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "dighalia",
            "name": "Dighalia",
            "nameBn": "দিঘলিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dighalia_sadar_1000",
                "name": "Dighalia Sadar",
                "nameBn": "দিঘলিয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "koyra",
            "name": "Koyra",
            "nameBn": "কয়রা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_koyra_sadar_1000",
                "name": "Koyra Sadar",
                "nameBn": "কয়রা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "paikgachha",
            "name": "Paikgachha",
            "nameBn": "পাইকগাছা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_paikgachha_sadar_1000",
                "name": "Paikgachha Sadar",
                "nameBn": "পাইকগাছা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "phultala",
            "name": "Phultala",
            "nameBn": "ফুলতলা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_phultala_sadar_1000",
                "name": "Phultala Sadar",
                "nameBn": "ফুলতলা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "rupsha",
            "name": "Rupsha",
            "nameBn": "রূপসা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_rupsha_sadar_1000",
                "name": "Rupsha Sadar",
                "nameBn": "রূপসা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "terokhada",
            "name": "Terokhada",
            "nameBn": "তেরখাদা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_terokhada_sadar_1000",
                "name": "Terokhada Sadar",
                "nameBn": "তেরখাদা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "jashore",
        "name": "Jashore",
        "nameBn": "যশোর",
        "allowed": true,
        "upazilas": [
          {
            "id": "jashore_sadar",
            "name": "Jashore Sadar",
            "nameBn": "যশোর সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_jashore_sadar_sadar_1000",
                "name": "Jashore Sadar Sadar",
                "nameBn": "যশোর সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "abhaynagar",
            "name": "Abhaynagar",
            "nameBn": "অভয়নগর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_abhaynagar_sadar_1000",
                "name": "Abhaynagar Sadar",
                "nameBn": "অভয়নগর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bagherpara",
            "name": "Bagherpara",
            "nameBn": "বাঘারপাড়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bagherpara_sadar_1000",
                "name": "Bagherpara Sadar",
                "nameBn": "বাঘারপাড়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "chaugachha",
            "name": "Chaugachha",
            "nameBn": "চৌগাছা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_chaugachha_sadar_1000",
                "name": "Chaugachha Sadar",
                "nameBn": "চৌগাছা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "jhikargachha",
            "name": "Jhikargachha",
            "nameBn": "ঝিকরগাছা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_jhikargachha_sadar_1000",
                "name": "Jhikargachha Sadar",
                "nameBn": "ঝিকরগাছা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "keshabpur",
            "name": "Keshabpur",
            "nameBn": "কেশবপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_keshabpur_sadar_1000",
                "name": "Keshabpur Sadar",
                "nameBn": "কেশবপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "manirampur",
            "name": "Manirampur",
            "nameBn": "মণিরামপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_manirampur_sadar_1000",
                "name": "Manirampur Sadar",
                "nameBn": "মণিরামপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sharsha",
            "name": "Sharsha",
            "nameBn": "শার্শা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sharsha_sadar_1000",
                "name": "Sharsha Sadar",
                "nameBn": "শার্শা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "bagerhat",
        "name": "Bagerhat",
        "nameBn": "বাগেরহাট",
        "allowed": true,
        "upazilas": [
          {
            "id": "bagerhat_sadar",
            "name": "Bagerhat Sadar",
            "nameBn": "বাগেরহাট সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bagerhat_sadar_sadar_1000",
                "name": "Bagerhat Sadar Sadar",
                "nameBn": "বাগেরহাট সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "chitalmari",
            "name": "Chitalmari",
            "nameBn": "চিতলমারী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_chitalmari_sadar_1000",
                "name": "Chitalmari Sadar",
                "nameBn": "চিতলমারী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "fakirhat",
            "name": "Fakirhat",
            "nameBn": "ফকিরহাট",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_fakirhat_sadar_1000",
                "name": "Fakirhat Sadar",
                "nameBn": "ফকিরহাট সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kachua_b",
            "name": "Kachua",
            "nameBn": "কচুয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kachua_b_sadar_1000",
                "name": "Kachua Sadar",
                "nameBn": "কচুয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "mollahat",
            "name": "Mollahat",
            "nameBn": "মোল্লাহাট",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_mollahat_sadar_1000",
                "name": "Mollahat Sadar",
                "nameBn": "মোল্লাহাট সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "mongla",
            "name": "Mongla",
            "nameBn": "মোংলা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_mongla_sadar_1000",
                "name": "Mongla Sadar",
                "nameBn": "মোংলা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "morrelganj",
            "name": "Morrelganj",
            "nameBn": "মোড়েলগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_morrelganj_sadar_1000",
                "name": "Morrelganj Sadar",
                "nameBn": "মোড়েলগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "rampal",
            "name": "Rampal",
            "nameBn": "রামপাল",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_rampal_sadar_1000",
                "name": "Rampal Sadar",
                "nameBn": "রামপাল সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sarankhola",
            "name": "Sarankhola",
            "nameBn": "শরণখোলা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sarankhola_sadar_1000",
                "name": "Sarankhola Sadar",
                "nameBn": "শরণখোলা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "satkhira",
        "name": "Satkhira",
        "nameBn": "সাতক্ষীরা",
        "allowed": true,
        "upazilas": [
          {
            "id": "satkhira_sadar",
            "name": "Satkhira Sadar",
            "nameBn": "সাতক্ষীরা সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_satkhira_sadar_sadar_1000",
                "name": "Satkhira Sadar Sadar",
                "nameBn": "সাতক্ষীরা সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "assasuni",
            "name": "Assasuni",
            "nameBn": "আশাশুনি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_assasuni_sadar_1000",
                "name": "Assasuni Sadar",
                "nameBn": "আশাশুনি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "debhata",
            "name": "Debhata",
            "nameBn": "দেবহাটা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_debhata_sadar_1000",
                "name": "Debhata Sadar",
                "nameBn": "দেবহাটা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kalaroa",
            "name": "Kalaroa",
            "nameBn": "ক্যালারোয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kalaroa_sadar_1000",
                "name": "Kalaroa Sadar",
                "nameBn": "ক্যালারোয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kaliganj_s",
            "name": "Kaliganj",
            "nameBn": "কালীগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kaliganj_s_kaliganj_1720",
                "name": "Kaliganj",
                "nameBn": "কালীগঞ্জ",
                "postCode": "1720",
                "allowed": true
              },
              {
                "id": "po_kaliganj_s_pubail_1721",
                "name": "Pubail",
                "nameBn": "পুবাইল",
                "postCode": "1721",
                "allowed": true
              },
              {
                "id": "po_kaliganj_s_santanpara_1722",
                "name": "Santanpara",
                "nameBn": "সন্তনপাড়া",
                "postCode": "1722",
                "allowed": true
              },
              {
                "id": "po_kaliganj_s_vaoal_jamalpur_1723",
                "name": "Vaoal Jamalpur",
                "nameBn": "ভাওয়াল জামালপুর",
                "postCode": "1723",
                "allowed": true
              }
            ]
          },
          {
            "id": "shyamnagar",
            "name": "Shyamnagar",
            "nameBn": "শ্যামনগর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_shyamnagar_sadar_1000",
                "name": "Shyamnagar Sadar",
                "nameBn": "শ্যামনগর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "tala",
            "name": "Tala",
            "nameBn": "তালা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_tala_sadar_1000",
                "name": "Tala Sadar",
                "nameBn": "তালা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "narail",
        "name": "Narail",
        "nameBn": "নড়াইল",
        "allowed": true,
        "upazilas": [
          {
            "id": "narail_sadar",
            "name": "Narail Sadar",
            "nameBn": "নড়াইল সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_narail_sadar_sadar_1000",
                "name": "Narail Sadar Sadar",
                "nameBn": "নড়াইল সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kalia",
            "name": "Kalia",
            "nameBn": "কালিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kalia_kaliakaar_1750",
                "name": "Kaliakaar",
                "nameBn": "কালিয়াকৈর",
                "postCode": "1750",
                "allowed": true
              },
              {
                "id": "po_kalia_safipur_1751",
                "name": "Safipur",
                "nameBn": "সফিপুর",
                "postCode": "1751",
                "allowed": true
              }
            ]
          },
          {
            "id": "lohagara_n",
            "name": "Lohagara",
            "nameBn": "লোহাগড়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_lohagara_n_sadar_1000",
                "name": "Lohagara Sadar",
                "nameBn": "লোহাগড়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "magura",
        "name": "Magura",
        "nameBn": "মাগুরা",
        "allowed": true,
        "upazilas": [
          {
            "id": "magura_sadar",
            "name": "Magura Sadar",
            "nameBn": "মাগুরা সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_magura_sadar_sadar_1000",
                "name": "Magura Sadar Sadar",
                "nameBn": "মাগুরা সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "mohammadpur_m",
            "name": "Mohammadpur",
            "nameBn": "মুহাম্মদপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_mohammadpur_m_mohammadpur_housing_1207",
                "name": "Mohammadpur Housing",
                "nameBn": "মোহাম্মদপুর হাউজিং",
                "postCode": "1207",
                "allowed": true
              },
              {
                "id": "po_mohammadpur_m_sangsad_bhabantso_1225",
                "name": "Sangsad BhabanTSO",
                "nameBn": "সংসদ ভবন টিএসও",
                "postCode": "1225",
                "allowed": true
              }
            ]
          },
          {
            "id": "shalikha",
            "name": "Shalikha",
            "nameBn": "শালিখা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_shalikha_sadar_1000",
                "name": "Shalikha Sadar",
                "nameBn": "শালিখা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sreepur_m",
            "name": "Sreepur",
            "nameBn": "শ্রীপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sreepur_m_barmi_1743",
                "name": "Barmi",
                "nameBn": "বর্মি",
                "postCode": "1743",
                "allowed": true
              },
              {
                "id": "po_sreepur_m_bashamur_1747",
                "name": "Bashamur",
                "nameBn": "বশামুর",
                "postCode": "1747",
                "allowed": true
              },
              {
                "id": "po_sreepur_m_boubi_1748",
                "name": "Boubi",
                "nameBn": "বাউবি",
                "postCode": "1748",
                "allowed": true
              },
              {
                "id": "po_sreepur_m_kawraid_1745",
                "name": "Kawraid",
                "nameBn": "কাওরাইদ",
                "postCode": "1745",
                "allowed": true
              },
              {
                "id": "po_sreepur_m_satkhamair_1744",
                "name": "Satkhamair",
                "nameBn": "সাতখামাইর",
                "postCode": "1744",
                "allowed": true
              },
              {
                "id": "po_sreepur_m_sreepur_1740",
                "name": "Sreepur",
                "nameBn": "শ্রীপুর",
                "postCode": "1740",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "jhenaidah",
        "name": "Jhenaidah",
        "nameBn": "ঝিনাইদহ",
        "allowed": true,
        "upazilas": [
          {
            "id": "jhenaidah_sadar",
            "name": "Jhenaidah Sadar",
            "nameBn": "ঝিনাইদহ সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_jhenaidah_sadar_sadar_1000",
                "name": "Jhenaidah Sadar Sadar",
                "nameBn": "ঝিনাইদহ সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "harinakunda",
            "name": "Harinakunda",
            "nameBn": "হরিণাকুণ্ডু",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_harinakunda_sadar_1000",
                "name": "Harinakunda Sadar",
                "nameBn": "হরিণাকুণ্ডু সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kaliganj_j",
            "name": "Kaliganj",
            "nameBn": "কালীগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kaliganj_j_kaliganj_1720",
                "name": "Kaliganj",
                "nameBn": "কালীগঞ্জ",
                "postCode": "1720",
                "allowed": true
              },
              {
                "id": "po_kaliganj_j_pubail_1721",
                "name": "Pubail",
                "nameBn": "পুবাইল",
                "postCode": "1721",
                "allowed": true
              },
              {
                "id": "po_kaliganj_j_santanpara_1722",
                "name": "Santanpara",
                "nameBn": "সন্তনপাড়া",
                "postCode": "1722",
                "allowed": true
              },
              {
                "id": "po_kaliganj_j_vaoal_jamalpur_1723",
                "name": "Vaoal Jamalpur",
                "nameBn": "ভাওয়াল জামালপুর",
                "postCode": "1723",
                "allowed": true
              }
            ]
          },
          {
            "id": "kotchandpur",
            "name": "Kotchandpur",
            "nameBn": "কোটচাঁদপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kotchandpur_sadar_1000",
                "name": "Kotchandpur Sadar",
                "nameBn": "কোটচাঁদপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "maheshpur_j",
            "name": "Maheshpur",
            "nameBn": "মহেশপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_maheshpur_j_sadar_1000",
                "name": "Maheshpur Sadar",
                "nameBn": "মহেশপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sailkupa",
            "name": "Sailkupa",
            "nameBn": "শৈলকুপা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sailkupa_sadar_1000",
                "name": "Sailkupa Sadar",
                "nameBn": "শৈলকুপা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "chuadanga",
        "name": "Chuadanga",
        "nameBn": "চুয়াডাঙ্গা",
        "allowed": true,
        "upazilas": [
          {
            "id": "chuadanga_sadar",
            "name": "Chuadanga Sadar",
            "nameBn": "চুয়াডাঙ্গা সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_chuadanga_sadar_sadar_1000",
                "name": "Chuadanga Sadar Sadar",
                "nameBn": "চুয়াডাঙ্গা সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "alamdanga",
            "name": "Alamdanga",
            "nameBn": "আলমডাঙ্গা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_alamdanga_sadar_1000",
                "name": "Alamdanga Sadar",
                "nameBn": "আলমডাঙ্গা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "damurhuda",
            "name": "Damurhuda",
            "nameBn": "দামুড়হুদা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_damurhuda_sadar_1000",
                "name": "Damurhuda Sadar",
                "nameBn": "দামুড়হুদা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "jibannagar",
            "name": "Jibannagar",
            "nameBn": "জীবননগর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_jibannagar_sadar_1000",
                "name": "Jibannagar Sadar",
                "nameBn": "জীবননগর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "kushtia",
        "name": "Kushtia",
        "nameBn": "কুষ্টিয়া",
        "allowed": true,
        "upazilas": [
          {
            "id": "kushtia_sadar",
            "name": "Kushtia Sadar",
            "nameBn": "কুষ্টিয়া সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kushtia_sadar_sadar_1000",
                "name": "Kushtia Sadar Sadar",
                "nameBn": "কুষ্টিয়া সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bheramara",
            "name": "Bheramara",
            "nameBn": "ভেড়ামারা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bheramara_sadar_1000",
                "name": "Bheramara Sadar",
                "nameBn": "ভেড়ামারা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "daulatpur_k",
            "name": "Daulatpur",
            "nameBn": "দৌলতপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_daulatpur_k_doulatpur_1860",
                "name": "Doulatpur",
                "nameBn": "দৌলতপুর",
                "postCode": "1860",
                "allowed": true
              }
            ]
          },
          {
            "id": "khoksa",
            "name": "Khoksa",
            "nameBn": "খোকসা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_khoksa_sadar_1000",
                "name": "Khoksa Sadar",
                "nameBn": "খোকসা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kumarkhali",
            "name": "Kumarkhali",
            "nameBn": "কুমারখালী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kumarkhali_sadar_1000",
                "name": "Kumarkhali Sadar",
                "nameBn": "কুমারখালী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "mirpur_k",
            "name": "Mirpur",
            "nameBn": "মিরপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_mirpur_k_mirpur_tso_1216",
                "name": "Mirpur TSO",
                "nameBn": "মিরপুর টিএসও",
                "postCode": "1216",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "meherpur",
        "name": "Meherpur",
        "nameBn": "মেহেরপুর",
        "allowed": true,
        "upazilas": [
          {
            "id": "meherpur_sadar",
            "name": "Meherpur Sadar",
            "nameBn": "মেহেরপুর সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_meherpur_sadar_sadar_1000",
                "name": "Meherpur Sadar Sadar",
                "nameBn": "মেহেরপুর সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "gangni",
            "name": "Gangni",
            "nameBn": "গাংনী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_gangni_sadar_1000",
                "name": "Gangni Sadar",
                "nameBn": "গাংনী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "mujibnagar",
            "name": "Mujibnagar",
            "nameBn": "মুজিবনগর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_mujibnagar_sadar_1000",
                "name": "Mujibnagar Sadar",
                "nameBn": "মুজিবনগর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "barisal",
    "name": "Barisal",
    "nameBn": "বরিশাল",
    "allowed": true,
    "districts": [
      {
        "id": "barishal",
        "name": "Barishal",
        "nameBn": "বরিশাল",
        "allowed": true,
        "upazilas": [
          {
            "id": "barishal_sadar",
            "name": "Barishal City",
            "nameBn": "বরিশাল নগর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_barishal_sadar_sadar_1000",
                "name": "Barishal City Sadar",
                "nameBn": "বরিশাল নগর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "agailjhara",
            "name": "Agailjhara",
            "nameBn": "আগৈলঝাড়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_agailjhara_sadar_1000",
                "name": "Agailjhara Sadar",
                "nameBn": "আগৈলঝাড়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "babuganj",
            "name": "Babuganj",
            "nameBn": "বাবুগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_babuganj_sadar_1000",
                "name": "Babuganj Sadar",
                "nameBn": "বাবুগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bakerganj",
            "name": "Bakerganj",
            "nameBn": "বাকেরগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bakerganj_sadar_1000",
                "name": "Bakerganj Sadar",
                "nameBn": "বাকেরগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "banaripara",
            "name": "Banaripara",
            "nameBn": "বানারীপাড়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_banaripara_sadar_1000",
                "name": "Banaripara Sadar",
                "nameBn": "বানারীপাড়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "gaurnadi",
            "name": "Gaurnadi",
            "nameBn": "গৌরনদী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_gaurnadi_sadar_1000",
                "name": "Gaurnadi Sadar",
                "nameBn": "গৌরনদী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "hizla",
            "name": "Hizla",
            "nameBn": "হিজলা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_hizla_sadar_1000",
                "name": "Hizla Sadar",
                "nameBn": "হিজলা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "mehendiganj",
            "name": "Mehendiganj",
            "nameBn": "মেহেন্দিগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_mehendiganj_sadar_1000",
                "name": "Mehendiganj Sadar",
                "nameBn": "মেহেন্দিগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "muladi",
            "name": "Muladi",
            "nameBn": "মুলাদী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_muladi_sadar_1000",
                "name": "Muladi Sadar",
                "nameBn": "মুলাদী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "wazirpur",
            "name": "Wazirpur",
            "nameBn": "উজিরপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_wazirpur_sadar_1000",
                "name": "Wazirpur Sadar",
                "nameBn": "উজিরপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "bhola",
        "name": "Bhola",
        "nameBn": "ভোলা",
        "allowed": true,
        "upazilas": [
          {
            "id": "bhola_sadar",
            "name": "Bhola Sadar",
            "nameBn": "ভোলা সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bhola_sadar_sadar_1000",
                "name": "Bhola Sadar Sadar",
                "nameBn": "ভোলা সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "burhanuddin",
            "name": "Burhanuddin",
            "nameBn": "বোরহানউদ্দিন",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_burhanuddin_sadar_1000",
                "name": "Burhanuddin Sadar",
                "nameBn": "বোরহানউদ্দিন সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "char_fasson",
            "name": "Char Fasson",
            "nameBn": "চর ফ্যাশন",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_char_fasson_sadar_1000",
                "name": "Char Fasson Sadar",
                "nameBn": "চর ফ্যাশন সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "daulatkhan",
            "name": "Daulatkhan",
            "nameBn": "দৌলতখান",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_daulatkhan_sadar_1000",
                "name": "Daulatkhan Sadar",
                "nameBn": "দৌলতখান সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "lalmohan",
            "name": "Lalmohan",
            "nameBn": "লালমোহন",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_lalmohan_sadar_1000",
                "name": "Lalmohan Sadar",
                "nameBn": "লালমোহন সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "manpura",
            "name": "Manpura",
            "nameBn": "মনপুরা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_manpura_sadar_1000",
                "name": "Manpura Sadar",
                "nameBn": "মনপুরা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "tazumuddin",
            "name": "Tazumuddin",
            "nameBn": "তজুমদ্দিন",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_tazumuddin_sadar_1000",
                "name": "Tazumuddin Sadar",
                "nameBn": "তজুমদ্দিন সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "patuakhali",
        "name": "Patuakhali",
        "nameBn": "পটুয়াখালী",
        "allowed": true,
        "upazilas": [
          {
            "id": "patuakhali_sadar",
            "name": "Patuakhali Sadar",
            "nameBn": "পটুয়াখালী সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_patuakhali_sadar_sadar_1000",
                "name": "Patuakhali Sadar Sadar",
                "nameBn": "পটুয়াখালী সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bauphal",
            "name": "Bauphal",
            "nameBn": "বাউফল",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bauphal_sadar_1000",
                "name": "Bauphal Sadar",
                "nameBn": "বাউফল সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "dashmina",
            "name": "Dashmina",
            "nameBn": "দশমিনা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dashmina_sadar_1000",
                "name": "Dashmina Sadar",
                "nameBn": "দশমিনা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "galachipa",
            "name": "Galachipa",
            "nameBn": "গলাচিপা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_galachipa_sadar_1000",
                "name": "Galachipa Sadar",
                "nameBn": "গলাচিপা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kalapara",
            "name": "Kalapara",
            "nameBn": "কলাপাড়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kalapara_sadar_1000",
                "name": "Kalapara Sadar",
                "nameBn": "কলাপাড়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "mirzaganj",
            "name": "Mirzaganj",
            "nameBn": "মির্জাগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_mirzaganj_sadar_1000",
                "name": "Mirzaganj Sadar",
                "nameBn": "মির্জাগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "rangabali",
            "name": "Rangabali",
            "nameBn": "রাঙ্গাবালী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_rangabali_sadar_1000",
                "name": "Rangabali Sadar",
                "nameBn": "রাঙ্গাবালী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "dumki",
            "name": "Dumki",
            "nameBn": "ডুমকি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dumki_sadar_1000",
                "name": "Dumki Sadar",
                "nameBn": "ডুমকি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "barguna",
        "name": "Barguna",
        "nameBn": "বরগুনা",
        "allowed": true,
        "upazilas": [
          {
            "id": "barguna_sadar",
            "name": "Barguna Sadar",
            "nameBn": "বরগুনা সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_barguna_sadar_sadar_1000",
                "name": "Barguna Sadar Sadar",
                "nameBn": "বরগুনা সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "amatali",
            "name": "Amatali",
            "nameBn": "আমতলী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_amatali_sadar_1000",
                "name": "Amatali Sadar",
                "nameBn": "আমতলী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bamna",
            "name": "Bamna",
            "nameBn": "বামনা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bamna_sadar_1000",
                "name": "Bamna Sadar",
                "nameBn": "বামনা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "betagi",
            "name": "Betagi",
            "nameBn": "বেতাগী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_betagi_sadar_1000",
                "name": "Betagi Sadar",
                "nameBn": "বেতাগী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "patharghata",
            "name": "Patharghata",
            "nameBn": "পাথরঘাটা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_patharghata_sadar_1000",
                "name": "Patharghata Sadar",
                "nameBn": "পাথরঘাটা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "taltali",
            "name": "Taltali",
            "nameBn": "তালতলী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_taltali_sadar_1000",
                "name": "Taltali Sadar",
                "nameBn": "তালতলী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "pirojpur",
        "name": "Pirojpur",
        "nameBn": "পিরোজপুর",
        "allowed": true,
        "upazilas": [
          {
            "id": "pirojpur_sadar",
            "name": "Pirojpur Sadar",
            "nameBn": "পিরোজপুর সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_pirojpur_sadar_sadar_1000",
                "name": "Pirojpur Sadar Sadar",
                "nameBn": "পিরোজপুর সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bhandaria",
            "name": "Bhandaria",
            "nameBn": "ভাণ্ডারিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bhandaria_sadar_1000",
                "name": "Bhandaria Sadar",
                "nameBn": "ভাণ্ডারিয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kawkhali_p",
            "name": "Kawkhali",
            "nameBn": "কাউখালী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kawkhali_p_sadar_1000",
                "name": "Kawkhali Sadar",
                "nameBn": "কাউখালী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "mathbaria",
            "name": "Mathbaria",
            "nameBn": "মঠবাড়িয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_mathbaria_sadar_1000",
                "name": "Mathbaria Sadar",
                "nameBn": "মঠবাড়িয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "nazirpur",
            "name": "Nazirpur",
            "nameBn": "নাজিরপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_nazirpur_sadar_1000",
                "name": "Nazirpur Sadar",
                "nameBn": "নাজিরপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "nesarabad",
            "name": "Nesarabad (Swarupkati)",
            "nameBn": "নেছারাবাদ (স্বরূপকাঠী)",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_nesarabad_sadar_1000",
                "name": "Nesarabad (Swarupkati) Sadar",
                "nameBn": "নেছারাবাদ (স্বরূপকাঠী) সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "zianagar",
            "name": "Indurkani (Zianagar)",
            "nameBn": "ইন্দুরকানী (জিয়ানগর)",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_zianagar_sadar_1000",
                "name": "Indurkani (Zianagar) Sadar",
                "nameBn": "ইন্দুরকানী (জিয়ানগর) সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "jhalokathi",
        "name": "Jhalokathi",
        "nameBn": "ঝালকাঠি",
        "allowed": true,
        "upazilas": [
          {
            "id": "jhalokathi_sadar",
            "name": "Jhalokathi Sadar",
            "nameBn": "ঝালকাঠি সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_jhalokathi_sadar_sadar_1000",
                "name": "Jhalokathi Sadar Sadar",
                "nameBn": "ঝালকাঠি সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kathalia",
            "name": "Kathalia",
            "nameBn": "কাঠালিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kathalia_sadar_1000",
                "name": "Kathalia Sadar",
                "nameBn": "কাঠালিয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "nalchity",
            "name": "Nalchity",
            "nameBn": "নলছিটি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_nalchity_sadar_1000",
                "name": "Nalchity Sadar",
                "nameBn": "নলছিটি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "rajapur_j",
            "name": "Rajapur",
            "nameBn": "রাজাপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_rajapur_j_sadar_1000",
                "name": "Rajapur Sadar",
                "nameBn": "রাজাপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "sylhet",
    "name": "Sylhet",
    "nameBn": "সিলেট",
    "allowed": true,
    "districts": [
      {
        "id": "sylhet_d",
        "name": "Sylhet",
        "nameBn": "সিলেট",
        "allowed": true,
        "upazilas": [
          {
            "id": "sylhet_sadar",
            "name": "Sylhet Sadar",
            "nameBn": "সিলেট সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sylhet_sadar_sadar_1000",
                "name": "Sylhet Sadar Sadar",
                "nameBn": "সিলেট সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "balaganj",
            "name": "Balaganj",
            "nameBn": "বালাগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_balaganj_sadar_1000",
                "name": "Balaganj Sadar",
                "nameBn": "বালাগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "beanibazar",
            "name": "Beanibazar",
            "nameBn": "বিয়ানীবাজার",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_beanibazar_sadar_1000",
                "name": "Beanibazar Sadar",
                "nameBn": "বিয়ানীবাজার সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bishwanath",
            "name": "Bishwanath",
            "nameBn": "বিশ্বনাথ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bishwanath_sadar_1000",
                "name": "Bishwanath Sadar",
                "nameBn": "বিশ্বনাথ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "companiganj_s",
            "name": "Companiganj",
            "nameBn": "কোম্পানীগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_companiganj_s_sadar_1000",
                "name": "Companiganj Sadar",
                "nameBn": "কোম্পানীগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "fenchuganj",
            "name": "Fenchuganj",
            "nameBn": "ফেঞ্চুগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_fenchuganj_sadar_1000",
                "name": "Fenchuganj Sadar",
                "nameBn": "ফেঞ্চুগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "golapganj",
            "name": "Golapganj",
            "nameBn": "গোলাপগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_golapganj_sadar_1000",
                "name": "Golapganj Sadar",
                "nameBn": "গোলাপগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "gowainghat",
            "name": "Gowainghat",
            "nameBn": "গোয়াইনঘাট",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_gowainghat_sadar_1000",
                "name": "Gowainghat Sadar",
                "nameBn": "গোয়াইনঘাট সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "jaintiapur",
            "name": "Jaintiapur",
            "nameBn": "জৈন্তাপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_jaintiapur_sadar_1000",
                "name": "Jaintiapur Sadar",
                "nameBn": "জৈন্তাপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kanaighat",
            "name": "Kanaighat",
            "nameBn": "কানাইঘাট",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kanaighat_sadar_1000",
                "name": "Kanaighat Sadar",
                "nameBn": "কানাইঘাট সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "osmani_nagar",
            "name": "Osmani Nagar",
            "nameBn": "ওসমানীনগর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_osmani_nagar_sadar_1000",
                "name": "Osmani Nagar Sadar",
                "nameBn": "ওসমানীনগর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "zakiganj",
            "name": "Zakiganj",
            "nameBn": "জকিগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_zakiganj_sadar_1000",
                "name": "Zakiganj Sadar",
                "nameBn": "জকিগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "dakshin_surma",
            "name": "Dakshin Surma",
            "nameBn": "দক্ষিণ সুরমা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dakshin_surma_sadar_1000",
                "name": "Dakshin Surma Sadar",
                "nameBn": "দক্ষিণ সুরমা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "moulvibazar",
        "name": "Moulvibazar",
        "nameBn": "মৌলভীবাজার",
        "allowed": true,
        "upazilas": [
          {
            "id": "moulvibazar_sadar",
            "name": "Moulvibazar Sadar",
            "nameBn": "মৌলভীবাজার সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_moulvibazar_sadar_sadar_1000",
                "name": "Moulvibazar Sadar Sadar",
                "nameBn": "মৌলভীবাজার সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "barlekha",
            "name": "Barlekha",
            "nameBn": "বড়লেখা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_barlekha_sadar_1000",
                "name": "Barlekha Sadar",
                "nameBn": "বড়লেখা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "juri",
            "name": "Juri",
            "nameBn": "জুড়ী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_juri_sadar_1000",
                "name": "Juri Sadar",
                "nameBn": "জুড়ী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kamalganj",
            "name": "Kamalganj",
            "nameBn": "কমলগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kamalganj_sadar_1000",
                "name": "Kamalganj Sadar",
                "nameBn": "কমলগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kulaura",
            "name": "Kulaura",
            "nameBn": "কুলাউড়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kulaura_sadar_1000",
                "name": "Kulaura Sadar",
                "nameBn": "কুলাউড়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "rajnagar_m",
            "name": "Rajnagar",
            "nameBn": "রাজনগর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_rajnagar_m_sadar_1000",
                "name": "Rajnagar Sadar",
                "nameBn": "রাজনগর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sreemangal",
            "name": "Sreemangal",
            "nameBn": "শ্রীমঙ্গল",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sreemangal_sadar_1000",
                "name": "Sreemangal Sadar",
                "nameBn": "শ্রীমঙ্গল সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "habiganj",
        "name": "Habiganj",
        "nameBn": "হবিগঞ্জ",
        "allowed": true,
        "upazilas": [
          {
            "id": "habiganj_sadar",
            "name": "Habiganj Sadar",
            "nameBn": "হবিগঞ্জ সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_habiganj_sadar_sadar_1000",
                "name": "Habiganj Sadar Sadar",
                "nameBn": "হবিগঞ্জ সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "ajmiriganj",
            "name": "Ajmiriganj",
            "nameBn": "আজমিরীগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_ajmiriganj_sadar_1000",
                "name": "Ajmiriganj Sadar",
                "nameBn": "আজমিরীগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bahubal",
            "name": "Bahubal",
            "nameBn": "বাহুবল",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bahubal_sadar_1000",
                "name": "Bahubal Sadar",
                "nameBn": "বাহুবল সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "baniyachong",
            "name": "Baniyachong",
            "nameBn": "বানিয়াচং",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_baniyachong_sadar_1000",
                "name": "Baniyachong Sadar",
                "nameBn": "বানিয়াচং সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "chunarughat",
            "name": "Chunarughat",
            "nameBn": "চুনারুঘাট",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_chunarughat_sadar_1000",
                "name": "Chunarughat Sadar",
                "nameBn": "চুনারুঘাট সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "lakhai",
            "name": "Lakhai",
            "nameBn": "লাখাই",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_lakhai_sadar_1000",
                "name": "Lakhai Sadar",
                "nameBn": "লাখাই সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "madhabpur",
            "name": "Madhabpur",
            "nameBn": "মাধবপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_madhabpur_sadar_1000",
                "name": "Madhabpur Sadar",
                "nameBn": "মাধবপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "nabiganj",
            "name": "Nabiganj",
            "nameBn": "নবীগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_nabiganj_sadar_1000",
                "name": "Nabiganj Sadar",
                "nameBn": "নবীগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sayestaganj",
            "name": "Sayestaganj",
            "nameBn": "শায়স্তাগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sayestaganj_sadar_1000",
                "name": "Sayestaganj Sadar",
                "nameBn": "শায়স্তাগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "sunamganj",
        "name": "Sunamganj",
        "nameBn": "সুনামগঞ্জ",
        "allowed": true,
        "upazilas": [
          {
            "id": "sunamganj_sadar",
            "name": "Sunamganj Sadar",
            "nameBn": "সুনামগঞ্জ সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sunamganj_sadar_sadar_1000",
                "name": "Sunamganj Sadar Sadar",
                "nameBn": "সুনামগঞ্জ সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bishwamambharpur",
            "name": "Bishwamambharpur",
            "nameBn": "বিশ্বম্ভরপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bishwamambharpur_sadar_1000",
                "name": "Bishwamambharpur Sadar",
                "nameBn": "বিশ্বম্ভরপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "chhatak",
            "name": "Chhatak",
            "nameBn": "ছাতক",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_chhatak_sadar_1000",
                "name": "Chhatak Sadar",
                "nameBn": "ছাতক সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "derai",
            "name": "Derai",
            "nameBn": "দিরাই",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_derai_sadar_1000",
                "name": "Derai Sadar",
                "nameBn": "দিরাই সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "dharamapasha",
            "name": "Dharamapasha",
            "nameBn": "ধর্মপাশা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dharamapasha_sadar_1000",
                "name": "Dharamapasha Sadar",
                "nameBn": "ধর্মপাশা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "dowarabazar",
            "name": "Dowarabazar",
            "nameBn": "দোয়ারাবাজার",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dowarabazar_sadar_1000",
                "name": "Dowarabazar Sadar",
                "nameBn": "দোয়ারাবাজার সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "jagannathpur",
            "name": "Jagannathpur",
            "nameBn": "জগন্নাথপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_jagannathpur_sadar_1000",
                "name": "Jagannathpur Sadar",
                "nameBn": "জগন্নাথপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "jamalganj_s",
            "name": "Jamalganj",
            "nameBn": "জামালগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_jamalganj_s_sadar_1000",
                "name": "Jamalganj Sadar",
                "nameBn": "জামালগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sullah",
            "name": "Sullah",
            "nameBn": "শাল্লা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sullah_sadar_1000",
                "name": "Sullah Sadar",
                "nameBn": "শাল্লা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "tahirpur",
            "name": "Tahirpur",
            "nameBn": "তাহিরপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_tahirpur_sadar_1000",
                "name": "Tahirpur Sadar",
                "nameBn": "তাহিরপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "shantiganj",
            "name": "Shantiganj",
            "nameBn": "শান্তিগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_shantiganj_sadar_1000",
                "name": "Shantiganj Sadar",
                "nameBn": "শান্তিগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "rangpur",
    "name": "Rangpur",
    "nameBn": "রংপুর",
    "allowed": true,
    "districts": [
      {
        "id": "rangpur_d",
        "name": "Rangpur",
        "nameBn": "রংপুর",
        "allowed": true,
        "upazilas": [
          {
            "id": "rangpur_sadar",
            "name": "Rangpur City",
            "nameBn": "রংপুর নগর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_rangpur_sadar_sadar_1000",
                "name": "Rangpur City Sadar",
                "nameBn": "রংপুর নগর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "badarganj",
            "name": "Badarganj",
            "nameBn": "বদরগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_badarganj_sadar_1000",
                "name": "Badarganj Sadar",
                "nameBn": "বদরগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "gangachhara",
            "name": "Gangachhara",
            "nameBn": "গংগাচড়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_gangachhara_sadar_1000",
                "name": "Gangachhara Sadar",
                "nameBn": "গংগাচড়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kaunia",
            "name": "Kaunia",
            "nameBn": "কাউনিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kaunia_sadar_1000",
                "name": "Kaunia Sadar",
                "nameBn": "কাউনিয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "mithapukur",
            "name": "Mithapukur",
            "nameBn": "মিঠাপুকুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_mithapukur_sadar_1000",
                "name": "Mithapukur Sadar",
                "nameBn": "মিঠাপুকুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "pirgachha",
            "name": "Pirgachha",
            "nameBn": "পীরগাছা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_pirgachha_sadar_1000",
                "name": "Pirgachha Sadar",
                "nameBn": "পীরগাছা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "pirganj_r",
            "name": "Pirganj",
            "nameBn": "পীরগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_pirganj_r_sadar_1000",
                "name": "Pirganj Sadar",
                "nameBn": "পীরগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "taraganj",
            "name": "Taraganj",
            "nameBn": "তারাগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_taraganj_sadar_1000",
                "name": "Taraganj Sadar",
                "nameBn": "তারাগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "dinajpur",
        "name": "Dinajpur",
        "nameBn": "দিনাজপুর",
        "allowed": true,
        "upazilas": [
          {
            "id": "dinajpur_sadar",
            "name": "Dinajpur Sadar",
            "nameBn": "দিনাজপুর সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dinajpur_sadar_sadar_1000",
                "name": "Dinajpur Sadar Sadar",
                "nameBn": "দিনাজপুর সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "birampur",
            "name": "Birampur",
            "nameBn": "বিরামপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_birampur_sadar_1000",
                "name": "Birampur Sadar",
                "nameBn": "বিরামপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "birganj",
            "name": "Birganj",
            "nameBn": "বীরগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_birganj_sadar_1000",
                "name": "Birganj Sadar",
                "nameBn": "বীরগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "biral",
            "name": "Biral",
            "nameBn": "বিরল",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_biral_sadar_1000",
                "name": "Biral Sadar",
                "nameBn": "বিরল সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bochaganj",
            "name": "Bochaganj",
            "nameBn": "বোচাগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bochaganj_sadar_1000",
                "name": "Bochaganj Sadar",
                "nameBn": "বোচাগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "chirirbandar",
            "name": "Chirirbandar",
            "nameBn": "চিরিরবন্দর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_chirirbandar_sadar_1000",
                "name": "Chirirbandar Sadar",
                "nameBn": "চিরিরবন্দর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "phulbari_d",
            "name": "Phulbari",
            "nameBn": "ফুলবাড়ী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_phulbari_d_sadar_1000",
                "name": "Phulbari Sadar",
                "nameBn": "ফুলবাড়ী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "ghoraghat",
            "name": "Ghoraghat",
            "nameBn": "ঘোড়াঘাট",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_ghoraghat_sadar_1000",
                "name": "Ghoraghat Sadar",
                "nameBn": "ঘোড়াঘাট সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "hakimpur",
            "name": "Hakimpur",
            "nameBn": "হাকিমপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_hakimpur_sadar_1000",
                "name": "Hakimpur Sadar",
                "nameBn": "হাকিমপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kaharole",
            "name": "Kaharole",
            "nameBn": "কাহারোল",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kaharole_sadar_1000",
                "name": "Kaharole Sadar",
                "nameBn": "কাহারোল সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "khansama",
            "name": "Khansama",
            "nameBn": "খানসামা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_khansama_sadar_1000",
                "name": "Khansama Sadar",
                "nameBn": "খানসামা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "nawabganj_din",
            "name": "Nawabganj",
            "nameBn": "নবাবগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_nawabganj_din_agla_1323",
                "name": "Agla",
                "nameBn": "আগলা",
                "postCode": "1323",
                "allowed": true
              },
              {
                "id": "po_nawabganj_din_churain_1325",
                "name": "Churain",
                "nameBn": "চূড়াইন",
                "postCode": "1325",
                "allowed": true
              },
              {
                "id": "po_nawabganj_din_daudpur_1322",
                "name": "Daudpur",
                "nameBn": "দাউদপুর",
                "postCode": "1322",
                "allowed": true
              },
              {
                "id": "po_nawabganj_din_hasnabad_1321",
                "name": "Hasnabad",
                "nameBn": "হাসনাবাদ",
                "postCode": "1321",
                "allowed": true
              },
              {
                "id": "po_nawabganj_din_khalpar_1324",
                "name": "Khalpar",
                "nameBn": "খালপার",
                "postCode": "1324",
                "allowed": true
              },
              {
                "id": "po_nawabganj_din_nawabganj_1320",
                "name": "Nawabganj",
                "nameBn": "নবাবগঞ্জ",
                "postCode": "1320",
                "allowed": true
              }
            ]
          },
          {
            "id": "parbatipur",
            "name": "Parbatipur",
            "nameBn": "পার্বতীপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_parbatipur_sadar_1000",
                "name": "Parbatipur Sadar",
                "nameBn": "পার্বতীপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "gaibandha",
        "name": "Gaibandha",
        "nameBn": "গাইবান্ধা",
        "allowed": true,
        "upazilas": [
          {
            "id": "gaibandha_sadar",
            "name": "Gaibandha Sadar",
            "nameBn": "গাইবান্ধা সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_gaibandha_sadar_sadar_1000",
                "name": "Gaibandha Sadar Sadar",
                "nameBn": "গাইবান্ধা সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "phulchhari",
            "name": "Phulchhari",
            "nameBn": "ফুলছড়ি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_phulchhari_sadar_1000",
                "name": "Phulchhari Sadar",
                "nameBn": "ফুলছড়ি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "gobindaganj",
            "name": "Gobindaganj",
            "nameBn": "গোবিন্দগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_gobindaganj_sadar_1000",
                "name": "Gobindaganj Sadar",
                "nameBn": "গোবিন্দগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "palashbari",
            "name": "Palashbari",
            "nameBn": "পলাশবাড়ী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_palashbari_sadar_1000",
                "name": "Palashbari Sadar",
                "nameBn": "পলাশবাড়ী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sadullapur",
            "name": "Sadullapur",
            "nameBn": "সাদুল্লাপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sadullapur_sadar_1000",
                "name": "Sadullapur Sadar",
                "nameBn": "সাদুল্লাপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sughatta",
            "name": "Sughatta",
            "nameBn": "সাঘাটা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sughatta_sadar_1000",
                "name": "Sughatta Sadar",
                "nameBn": "সাঘাটা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sundarganj",
            "name": "Sundarganj",
            "nameBn": "সুন্দরগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sundarganj_sadar_1000",
                "name": "Sundarganj Sadar",
                "nameBn": "সুন্দরগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "nilphamari",
        "name": "Nilphamari",
        "nameBn": "নীলফামারী",
        "allowed": true,
        "upazilas": [
          {
            "id": "nilphamari_sadar",
            "name": "Nilphamari Sadar",
            "nameBn": "নীলফামারী সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_nilphamari_sadar_sadar_1000",
                "name": "Nilphamari Sadar Sadar",
                "nameBn": "নীলফামারী সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "dimla",
            "name": "Dimla",
            "nameBn": "ডিমলা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dimla_sadar_1000",
                "name": "Dimla Sadar",
                "nameBn": "ডিমলা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "domar",
            "name": "Domar",
            "nameBn": "ডোমার",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_domar_sadar_1000",
                "name": "Domar Sadar",
                "nameBn": "ডোমার সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "jaldhaka",
            "name": "Jaldhaka",
            "nameBn": "জলঢাকা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_jaldhaka_sadar_1000",
                "name": "Jaldhaka Sadar",
                "nameBn": "জলঢাকা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kishoreganj_n",
            "name": "Kishoreganj",
            "nameBn": "কিশোরগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kishoreganj_n_sadar_1000",
                "name": "Kishoreganj Sadar",
                "nameBn": "কিশোরগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "saidpur",
            "name": "Saidpur",
            "nameBn": "সৈয়দপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_saidpur_sadar_1000",
                "name": "Saidpur Sadar",
                "nameBn": "সৈয়দপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "kurigram",
        "name": "Kurigram",
        "nameBn": "কুড়িগ্রাম",
        "allowed": true,
        "upazilas": [
          {
            "id": "kurigram_sadar",
            "name": "Kurigram Sadar",
            "nameBn": "কুড়িগ্রাম সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kurigram_sadar_sadar_1000",
                "name": "Kurigram Sadar Sadar",
                "nameBn": "কুড়িগ্রাম সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "bhurungamari",
            "name": "Bhurungamari",
            "nameBn": "ভুরুঙ্গামারী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bhurungamari_sadar_1000",
                "name": "Bhurungamari Sadar",
                "nameBn": "ভুরুঙ্গামারী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "char_rajibpur",
            "name": "Char Rajibpur",
            "nameBn": "চর রাজিবপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_char_rajibpur_sadar_1000",
                "name": "Char Rajibpur Sadar",
                "nameBn": "চর রাজিবপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "chilmari",
            "name": "Chilmari",
            "nameBn": "চিলমারী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_chilmari_sadar_1000",
                "name": "Chilmari Sadar",
                "nameBn": "চিলমারী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "phulbari_k",
            "name": "Phulbari",
            "nameBn": "ফুলবাড়ী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_phulbari_k_sadar_1000",
                "name": "Phulbari Sadar",
                "nameBn": "ফুলবাড়ী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "nageshwari",
            "name": "Nageshwari",
            "nameBn": "নাগেশ্বরী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_nageshwari_sadar_1000",
                "name": "Nageshwari Sadar",
                "nameBn": "নাগেশ্বরী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "rajarhat",
            "name": "Rajarhat",
            "nameBn": "রাজারহাট",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_rajarhat_sadar_1000",
                "name": "Rajarhat Sadar",
                "nameBn": "রাজারহাট সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "raomari",
            "name": "Raomari",
            "nameBn": "রৌমারী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_raomari_sadar_1000",
                "name": "Raomari Sadar",
                "nameBn": "রৌমারী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "ulipur",
            "name": "Ulipur",
            "nameBn": "উলিপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_ulipur_sadar_1000",
                "name": "Ulipur Sadar",
                "nameBn": "উলিপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "lalmonirhat",
        "name": "Lalmonirhat",
        "nameBn": "লালমনিরহাট",
        "allowed": true,
        "upazilas": [
          {
            "id": "lalmonirhat_sadar",
            "name": "Lalmonirhat Sadar",
            "nameBn": "লালমনিরহাট সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_lalmonirhat_sadar_sadar_1000",
                "name": "Lalmonirhat Sadar Sadar",
                "nameBn": "লালমনিরহাট সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "aditmari",
            "name": "Aditmari",
            "nameBn": "আদিতমারী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_aditmari_sadar_1000",
                "name": "Aditmari Sadar",
                "nameBn": "আদিতমারী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "hatibandha",
            "name": "Hatibandha",
            "nameBn": "হাতীবান্ধা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_hatibandha_sadar_1000",
                "name": "Hatibandha Sadar",
                "nameBn": "হাতীবান্ধা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kaliganj_l",
            "name": "Kaliganj",
            "nameBn": "কালীগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kaliganj_l_kaliganj_1720",
                "name": "Kaliganj",
                "nameBn": "কালীগঞ্জ",
                "postCode": "1720",
                "allowed": true
              },
              {
                "id": "po_kaliganj_l_pubail_1721",
                "name": "Pubail",
                "nameBn": "পুবাইল",
                "postCode": "1721",
                "allowed": true
              },
              {
                "id": "po_kaliganj_l_santanpara_1722",
                "name": "Santanpara",
                "nameBn": "সন্তনপাড়া",
                "postCode": "1722",
                "allowed": true
              },
              {
                "id": "po_kaliganj_l_vaoal_jamalpur_1723",
                "name": "Vaoal Jamalpur",
                "nameBn": "ভাওয়াল জামালপুর",
                "postCode": "1723",
                "allowed": true
              }
            ]
          },
          {
            "id": "patgram",
            "name": "Patgram",
            "nameBn": "পাটগ্রাম",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_patgram_sadar_1000",
                "name": "Patgram Sadar",
                "nameBn": "পাটগ্রাম সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "thakurgaon",
        "name": "Thakurgaon",
        "nameBn": "ঠাকুরগাঁও",
        "allowed": true,
        "upazilas": [
          {
            "id": "thakurgaon_sadar",
            "name": "Thakurgaon Sadar",
            "nameBn": "ঠাকুরগাঁও সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_thakurgaon_sadar_sadar_1000",
                "name": "Thakurgaon Sadar Sadar",
                "nameBn": "ঠাকুরগাঁও সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "baliadangi",
            "name": "Baliadangi",
            "nameBn": "বালিয়াডাঙি",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_baliadangi_sadar_1000",
                "name": "Baliadangi Sadar",
                "nameBn": "বালিয়াডাঙি সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "haripur",
            "name": "Haripur",
            "nameBn": "হরিপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_haripur_sadar_1000",
                "name": "Haripur Sadar",
                "nameBn": "হরিপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "pirganj_t",
            "name": "Pirganj",
            "nameBn": "পীরগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_pirganj_t_sadar_1000",
                "name": "Pirganj Sadar",
                "nameBn": "পীরগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "ranisankail",
            "name": "Ranisankail",
            "nameBn": "রাণীশংকৈল",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_ranisankail_sadar_1000",
                "name": "Ranisankail Sadar",
                "nameBn": "রাণীশংকৈল সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "panchagarh",
        "name": "Panchagarh",
        "nameBn": "পঞ্চগড়",
        "allowed": true,
        "upazilas": [
          {
            "id": "panchagarh_sadar",
            "name": "Panchagarh Sadar",
            "nameBn": "পঞ্চগড় সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_panchagarh_sadar_sadar_1000",
                "name": "Panchagarh Sadar Sadar",
                "nameBn": "পঞ্চগড় সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "atwari",
            "name": "Atwari",
            "nameBn": "আটোয়ারী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_atwari_sadar_1000",
                "name": "Atwari Sadar",
                "nameBn": "আটোয়ারী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "boda",
            "name": "Boda",
            "nameBn": "বোদা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_boda_sadar_1000",
                "name": "Boda Sadar",
                "nameBn": "বোদা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "debi_ganj",
            "name": "Debiganj",
            "nameBn": "দেবীগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_debi_ganj_sadar_1000",
                "name": "Debiganj Sadar",
                "nameBn": "দেবীগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "tetulia",
            "name": "Tetulia",
            "nameBn": "তেঁতুলিয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_tetulia_sadar_1000",
                "name": "Tetulia Sadar",
                "nameBn": "তেঁতুলিয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "mymensingh",
    "name": "Mymensingh",
    "nameBn": "ময়মনসিংহ",
    "allowed": true,
    "districts": [
      {
        "id": "mymensingh_d",
        "name": "Mymensingh",
        "nameBn": "ময়মনসিংহ",
        "allowed": true,
        "upazilas": [
          {
            "id": "mymensingh_sadar",
            "name": "Mymensingh Sadar",
            "nameBn": "ময়মনসিংহ সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_mymensingh_sadar_agriculture_universi_2202",
                "name": "Agriculture Universi",
                "nameBn": "কৃষি বিশ্ববিদ্যালয়",
                "postCode": "2202",
                "allowed": true
              },
              {
                "id": "po_mymensingh_sadar_biddyaganj_2204",
                "name": "Biddyaganj",
                "nameBn": "বিদ্যগঞ্জ",
                "postCode": "2204",
                "allowed": true
              },
              {
                "id": "po_mymensingh_sadar_kawatkhali_2201",
                "name": "Kawatkhali",
                "nameBn": "কাওয়াটখালী",
                "postCode": "2201",
                "allowed": true
              },
              {
                "id": "po_mymensingh_sadar_mymensingh_sadar_2200",
                "name": "Mymensingh Sadar",
                "nameBn": "ময়মনসিংহ সদর",
                "postCode": "2200",
                "allowed": true
              },
              {
                "id": "po_mymensingh_sadar_pearpur_2205",
                "name": "Pearpur",
                "nameBn": "পিয়ারপুর",
                "postCode": "2205",
                "allowed": true
              },
              {
                "id": "po_mymensingh_sadar_shombhuganj_2203",
                "name": "Shombhuganj",
                "nameBn": "শম্ভুগঞ্জ",
                "postCode": "2203",
                "allowed": true
              }
            ]
          },
          {
            "id": "bhaluka",
            "name": "Bhaluka",
            "nameBn": "ভালুকা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_bhaluka_bhaluka_2240",
                "name": "Bhaluka",
                "nameBn": "ভালুকা",
                "postCode": "2240",
                "allowed": true
              }
            ]
          },
          {
            "id": "dhobaura",
            "name": "Dhobaura",
            "nameBn": "ধোবাউড়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dhobaura_sadar_1000",
                "name": "Dhobaura Sadar",
                "nameBn": "ধোবাউড়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "fulbaria",
            "name": "Fulbaria",
            "nameBn": "ফুলবাড়ীয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_fulbaria_fulbaria_2216",
                "name": "Fulbaria",
                "nameBn": "ফুলবাড়ীয়া",
                "postCode": "2216",
                "allowed": true
              }
            ]
          },
          {
            "id": "gafargaon",
            "name": "Gafargaon",
            "nameBn": "গফরগাঁও",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_gafargaon_duttarbazar_2234",
                "name": "Duttarbazar",
                "nameBn": "দত্তবাজার",
                "postCode": "2234",
                "allowed": true
              },
              {
                "id": "po_gafargaon_gaforgaon_2230",
                "name": "Gafargaon",
                "nameBn": "গফরগাঁও",
                "postCode": "2230",
                "allowed": true
              },
              {
                "id": "po_gafargaon_kandipara_2233",
                "name": "Kandipara",
                "nameBn": "কান্ডিপাড়া",
                "postCode": "2233",
                "allowed": true
              },
              {
                "id": "po_gafargaon_shibganj_2231",
                "name": "Shibganj",
                "nameBn": "শিবগঞ্জ",
                "postCode": "2231",
                "allowed": true
              },
              {
                "id": "po_gafargaon_usti_2232",
                "name": "Usti",
                "nameBn": "উস্তি",
                "postCode": "2232",
                "allowed": true
              }
            ]
          },
          {
            "id": "gauripur",
            "name": "Gauripur",
            "nameBn": "গৌরীপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_gauripur_gouripur_2270",
                "name": "Gouripur",
                "nameBn": "গৌরীপুর",
                "postCode": "2270",
                "allowed": true
              },
              {
                "id": "po_gauripur_ramgopalpur_2271",
                "name": "Ramgopalpur",
                "nameBn": "রামগোপালপুর",
                "postCode": "2271",
                "allowed": true
              }
            ]
          },
          {
            "id": "haluaghat",
            "name": "Haluaghat",
            "nameBn": "হালুয়াঘাট",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_haluaghat_dhara_2261",
                "name": "Dhara",
                "nameBn": "ধারা",
                "postCode": "2261",
                "allowed": true
              },
              {
                "id": "po_haluaghat_haluaghat_2260",
                "name": "Haluaghat",
                "nameBn": "হালুয়াঘাট",
                "postCode": "2260",
                "allowed": true
              },
              {
                "id": "po_haluaghat_munshirhat_2262",
                "name": "Munshirhat",
                "nameBn": "মুন্সীরহাট",
                "postCode": "2262",
                "allowed": true
              }
            ]
          },
          {
            "id": "ishwarganj",
            "name": "Ishwarganj",
            "nameBn": "ঈশ্বরগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_ishwarganj_atharabari_2282",
                "name": "Atharabari",
                "nameBn": "আঠারবাড়ী",
                "postCode": "2282",
                "allowed": true
              },
              {
                "id": "po_ishwarganj_isshwargonj_2280",
                "name": "Isshwargonj",
                "nameBn": "ঈশ্বরগঞ্জ",
                "postCode": "2280",
                "allowed": true
              },
              {
                "id": "po_ishwarganj_sohagi_2281",
                "name": "Sohagi",
                "nameBn": "সোহাগী",
                "postCode": "2281",
                "allowed": true
              }
            ]
          },
          {
            "id": "muktagachha",
            "name": "Muktagachha",
            "nameBn": "মুক্তাগাছা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_muktagachha_muktagachha_2210",
                "name": "Muktagachha",
                "nameBn": "মুক্তাগাছা",
                "postCode": "2210",
                "allowed": true
              }
            ]
          },
          {
            "id": "nandail",
            "name": "Nandail",
            "nameBn": "নান্দাইল",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_nandail_gangail_2291",
                "name": "Gangail",
                "nameBn": "গাংগাইল",
                "postCode": "2291",
                "allowed": true
              },
              {
                "id": "po_nandail_nandail_2290",
                "name": "Nandail",
                "nameBn": "নন্দাইল",
                "postCode": "2290",
                "allowed": true
              }
            ]
          },
          {
            "id": "phulpur",
            "name": "Phulpur",
            "nameBn": "ফুলপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_phulpur_beltia_2251",
                "name": "Beltia",
                "nameBn": "বেলটিয়া",
                "postCode": "2251",
                "allowed": true
              },
              {
                "id": "po_phulpur_phulpur_2250",
                "name": "Phulpur",
                "nameBn": "ফুলপুর",
                "postCode": "2250",
                "allowed": true
              },
              {
                "id": "po_phulpur_tarakanda_2252",
                "name": "Tarakanda",
                "nameBn": "তারাকান্দা",
                "postCode": "2252",
                "allowed": true
              }
            ]
          },
          {
            "id": "tarakanda",
            "name": "Tarakanda",
            "nameBn": "তারাকান্দা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_tarakanda_sadar_1000",
                "name": "Tarakanda Sadar",
                "nameBn": "তারাকান্দা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "netrokona",
        "name": "Netrokona",
        "nameBn": "নেত্রকোণা",
        "allowed": true,
        "upazilas": [
          {
            "id": "netrokona_sadar",
            "name": "Netrokona Sadar",
            "nameBn": "নেত্রকোণা সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_netrokona_sadar_sadar_1000",
                "name": "Netrokona Sadar Sadar",
                "nameBn": "নেত্রকোণা সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "atpara",
            "name": "Atpara",
            "nameBn": "আটপাড়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_atpara_sadar_1000",
                "name": "Atpara Sadar",
                "nameBn": "আটপাড়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "barhatta",
            "name": "Barhatta",
            "nameBn": "বারহাট্টা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_barhatta_sadar_1000",
                "name": "Barhatta Sadar",
                "nameBn": "বারহাট্টা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "durgapur_n",
            "name": "Durgapur",
            "nameBn": "দুর্গাপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_durgapur_n_sadar_1000",
                "name": "Durgapur Sadar",
                "nameBn": "দুর্গাপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kalmakanda",
            "name": "Kalmakanda",
            "nameBn": "কলমাকান্দা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kalmakanda_sadar_1000",
                "name": "Kalmakanda Sadar",
                "nameBn": "কলমাকান্দা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "kendua",
            "name": "Kendua",
            "nameBn": "কেন্দুয়া",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_kendua_sadar_1000",
                "name": "Kendua Sadar",
                "nameBn": "কেন্দুয়া সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "madan",
            "name": "Madan",
            "nameBn": "মদন",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_madan_sadar_1000",
                "name": "Madan Sadar",
                "nameBn": "মদন সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "mohanganj",
            "name": "Mohanganj",
            "nameBn": "মোহনগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_mohanganj_sadar_1000",
                "name": "Mohanganj Sadar",
                "nameBn": "মোহনগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "khaliajuri",
            "name": "Khaliajuri",
            "nameBn": "খালিয়াজুড়ী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_khaliajuri_sadar_1000",
                "name": "Khaliajuri Sadar",
                "nameBn": "খালিয়াজুড়ী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "purbadhala",
            "name": "Purbadhala",
            "nameBn": "পূর্বধলা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_purbadhala_sadar_1000",
                "name": "Purbadhala Sadar",
                "nameBn": "পূর্বধলা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "sherpur",
        "name": "Sherpur",
        "nameBn": "শেরপুর",
        "allowed": true,
        "upazilas": [
          {
            "id": "sherpur_sadar",
            "name": "Sherpur Sadar",
            "nameBn": "শেরপুর সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sherpur_sadar_sadar_1000",
                "name": "Sherpur Sadar Sadar",
                "nameBn": "শেরপুর সদর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "jhenaigati",
            "name": "Jhenaigati",
            "nameBn": "ঝিনাইগাতী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_jhenaigati_sadar_1000",
                "name": "Jhenaigati Sadar",
                "nameBn": "ঝিনাইগাতী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "nakla",
            "name": "Nakla",
            "nameBn": "নকলা",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_nakla_sadar_1000",
                "name": "Nakla Sadar",
                "nameBn": "নকলা সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "nalitabari",
            "name": "Nalitabari",
            "nameBn": "নালিতাবাড়ী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_nalitabari_sadar_1000",
                "name": "Nalitabari Sadar",
                "nameBn": "নালিতাবাড়ী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sreebardi",
            "name": "Sreebardi",
            "nameBn": "শ্রীবরদী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sreebardi_sadar_1000",
                "name": "Sreebardi Sadar",
                "nameBn": "শ্রীবরদী সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          }
        ]
      },
      {
        "id": "jamalpur",
        "name": "Jamalpur",
        "nameBn": "জামালপুর",
        "allowed": true,
        "upazilas": [
          {
            "id": "jamalpur_sadar",
            "name": "Jamalpur Sadar",
            "nameBn": "জামালপুর সদর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_jamalpur_sadar_jamalpur_2000",
                "name": "Jamalpur",
                "nameBn": "জামালপুর",
                "postCode": "2000",
                "allowed": true
              },
              {
                "id": "po_jamalpur_sadar_nandina_2001",
                "name": "Nandina",
                "nameBn": "নান্দিনা",
                "postCode": "2001",
                "allowed": true
              },
              {
                "id": "po_jamalpur_sadar_narundi_2002",
                "name": "Narundi",
                "nameBn": "নরুন্দি",
                "postCode": "2002",
                "allowed": true
              }
            ]
          },
          {
            "id": "baksiganj",
            "name": "Baksiganj",
            "nameBn": "বকশীগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_baksiganj_sadar_1000",
                "name": "Baksiganj Sadar",
                "nameBn": "বকশীগঞ্জ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "dewanganj",
            "name": "Dewanganj",
            "nameBn": "দেওয়ানগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_dewanganj_dewangonj_2030",
                "name": "Dewangonj",
                "nameBn": "দেওয়ানগঞ্জ",
                "postCode": "2030",
                "allowed": true
              },
              {
                "id": "po_dewanganj_dewangonj_s__mills_2031",
                "name": "Dewangonj S. Mills",
                "nameBn": "দেওয়ানগঞ্জ চিনিকল",
                "postCode": "2031",
                "allowed": true
              }
            ]
          },
          {
            "id": "isampur",
            "name": "Isampur",
            "nameBn": "ইসলামপুর",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_isampur_sadar_1000",
                "name": "Isampur Sadar",
                "nameBn": "ইসলামপুর সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "madarganj",
            "name": "Madarganj",
            "nameBn": "মাদারগঞ্জ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_madarganj_balijhuri_2041",
                "name": "Balijhuri",
                "nameBn": "বালিজুড়ী",
                "postCode": "2041",
                "allowed": true
              },
              {
                "id": "po_madarganj_mathargonj_2040",
                "name": "Mathargonj",
                "nameBn": "মাদারগঞ্জ",
                "postCode": "2040",
                "allowed": true
              }
            ]
          },
          {
            "id": "melandaha",
            "name": "Melandaha",
            "nameBn": "মেলান্দহ",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_melandaha_sadar_1000",
                "name": "Melandaha Sadar",
                "nameBn": "মেলান্দহ সদর",
                "postCode": "1000",
                "allowed": true
              }
            ]
          },
          {
            "id": "sarishabari",
            "name": "Sarishabari",
            "nameBn": "সরিষাবাড়ী",
            "allowed": true,
            "postOffices": [
              {
                "id": "po_sarishabari_bausee_2052",
                "name": "Bausee",
                "nameBn": "বাউসী",
                "postCode": "2052",
                "allowed": true
              },
              {
                "id": "po_sarishabari_gunerbari_2051",
                "name": "Gunerbari",
                "nameBn": "গুনারীতলা",
                "postCode": "2051",
                "allowed": true
              },
              {
                "id": "po_sarishabari_jagannath_ghat_2053",
                "name": "Jagannath Ghat",
                "nameBn": "জগন্নাথ ঘাট",
                "postCode": "2053",
                "allowed": true
              },
              {
                "id": "po_sarishabari_jamuna_sar_karkhana_2055",
                "name": "Jamuna Sar Karkhana",
                "nameBn": "যমুনা সার কারখানা",
                "postCode": "2055",
                "allowed": true
              },
              {
                "id": "po_sarishabari_pingna_2054",
                "name": "Pingna",
                "nameBn": "পিংনা",
                "postCode": "2054",
                "allowed": true
              },
              {
                "id": "po_sarishabari_shorishabari_2050",
                "name": "Shorishabari",
                "nameBn": "সরিষাবাড়ী",
                "postCode": "2050",
                "allowed": true
              }
            ]
          }
        ]
      }
    ]
  }
]
